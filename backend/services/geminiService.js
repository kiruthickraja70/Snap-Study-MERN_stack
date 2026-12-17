import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorMiddleware.js';

const MAX_CONTEXT_CHARS = 45000;

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function prepareDocumentContext(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) {
    throw new AppError('Document has no readable text for AI processing.', 400);
  }
  if (trimmed.length <= MAX_CONTEXT_CHARS) {
    return { context: trimmed, truncated: false };
  }
  return {
    context: `${trimmed.slice(0, MAX_CONTEXT_CHARS)}\n\n[Note: Document was truncated to ${MAX_CONTEXT_CHARS} characters for processing.]`,
    truncated: true,
  };
}

function parseJsonResponse(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    throw new AppError('AI returned an invalid structured response. Please try again.', 502);
  }
}

export function extractStatusCode(err) {
  const direct = err?.status || err?.statusCode || err?.code;
  if (typeof direct === 'number') return direct;
  const msg = String(err?.message || '').toLowerCase();
  if (msg.includes('404') || msg.includes('not_found') || msg.includes('not found') || msg.includes('no longer available')) {
    return 404;
  }
  if (msg.includes('429') || msg.includes('rate') || msg.includes('quota') || msg.includes('resource_exhausted')) {
    return 429;
  }
  if (msg.includes('401') || msg.includes('403') || msg.includes('api key') || msg.includes('permission') || msg.includes('unauthenticated')) {
    return 401;
  }
  if (msg.includes('400') || msg.includes('invalid_argument') || msg.includes('invalid request')) {
    return 400;
  }
  if (msg.includes('503') || msg.includes('unavailable') || msg.includes('high demand') || msg.includes('timeout') || msg.includes('timed out')) {
    return 503;
  }
  if (msg.includes('500') || msg.includes('internal')) {
    return 500;
  }
  return 502;
}

export function isTransientStatus(status) {
  return status === 429 || status === 500 || status === 503;
}

export function mapGeminiError(err) {
  if (err instanceof AppError) return err;
  const status = extractStatusCode(err);

  if (status === 400) {
    return new AppError('Invalid request sent to Gemini AI. Please check your input or document.', 400);
  }
  if (status === 401 || status === 403) {
    return new AppError('Gemini API authentication or permission failed. Verify GEMINI_API_KEY in backend/.env.', 502);
  }
  if (status === 404) {
    return new AppError(
      'The configured Gemini model was not found or is no longer available. Update GEMINI_MODEL in backend/.env.',
      502
    );
  }
  if (status === 429) {
    return new AppError('Gemini API rate limit exceeded. Please wait a moment and retry.', 429);
  }
  if (status === 500 || status === 503) {
    return new AppError(
      'Gemini AI is temporarily experiencing high demand. Please try again in a few moments.',
      503
    );
  }
  return new AppError(`Gemini AI request failed: ${err?.message || 'Unknown error'}`, 502);
}

async function withTimeout(promise, timeoutMs) {
  if (!timeoutMs || timeoutMs <= 0) return promise;
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const timeoutErr = new Error(`Gemini API request timed out after ${timeoutMs}ms`);
      timeoutErr.status = 503;
      reject(timeoutErr);
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timer);
  }
}

export function createGeminiService({
  getConfig = () => env,
  clientFactory = (apiKey) => new GoogleGenAI({ apiKey }),
  sleep = defaultSleep,
} = {}) {
  function getClient() {
    const cfg = getConfig();
    if (!cfg.geminiApiKey || cfg.geminiApiKey === 'your_google_gemini_api_key_here') {
      throw new AppError(
        'Gemini API is not configured. Set GEMINI_API_KEY in backend/.env to enable AI features.',
        503
      );
    }
    return { ai: clientFactory(cfg.geminiApiKey), cfg };
  }

  async function callModelWithRetries(ai, model, prompt, { json, maxRetries, timeoutMs }) {
    let lastError;
    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      try {
        const response = await withTimeout(
          ai.models.generateContent({
            model,
            contents: prompt,
            ...(json ? { config: { responseMimeType: 'application/json' } } : {}),
          }),
          timeoutMs
        );
        const text = response?.text;
        if (!text || !text.trim()) {
          throw new AppError('Gemini AI returned an empty response.', 502);
        }
        return text.trim();
      } catch (err) {
        lastError = err;
        if (err instanceof AppError) throw err;

        const status = extractStatusCode(err);
        // Do not retry auth (401/403), bad request (400), or unsupported model (404) on the same model
        if (!isTransientStatus(status) || attempt === maxRetries) {
          throw err;
        }

        const backoffMs = Math.min(1000 * 2 ** attempt, 8000);
        await sleep(backoffMs);
      }
    }
    throw lastError;
  }

  async function generateText(prompt, { json = false } = {}) {
    const { ai, cfg } = getClient();
    const primaryModel = cfg.geminiModel || 'gemini-3.5-flash-lite';
    const fallbackModel = cfg.geminiFallbackModel;
    const maxRetries = Number.isInteger(cfg.geminiMaxRetries) ? cfg.geminiMaxRetries : 2;
    const timeoutMs = cfg.geminiTimeoutMs || 30000;

    try {
      return await callModelWithRetries(ai, primaryModel, prompt, { json, maxRetries, timeoutMs });
    } catch (primaryErr) {
      if (primaryErr instanceof AppError) throw primaryErr;
      const status = extractStatusCode(primaryErr);

      // Only fall back on unsupported/not-found model (404) or exhausted transient errors (429/500/503)
      const canFallback =
        fallbackModel &&
        fallbackModel !== primaryModel &&
        (status === 404 || isTransientStatus(status));

      if (!canFallback) {
        throw mapGeminiError(primaryErr);
      }

      try {
        return await callModelWithRetries(ai, fallbackModel, prompt, {
          json,
          maxRetries: Math.min(maxRetries, 1),
          timeoutMs,
        });
      } catch (fallbackErr) {
        throw mapGeminiError(fallbackErr);
      }
    }
  }

  async function generateDocumentSummary(documentText, title) {
    const { context } = prepareDocumentContext(documentText);
    const prompt = `You are an expert academic study assistant. Analyze the study material titled "${title}" and return ONLY valid JSON with this exact schema:
{
  "summary": "A clear, well-structured, concise summary (2-4 paragraphs) of the material.",
  "keyPoints": ["5 to 8 important learning points as concise strings"],
  "definitions": [{"term": "Key Term", "definition": "Clear definition based on the text"}],
  "examNotes": ["3 to 5 actionable exam preparation tips or common pitfalls based on the text"]
}

Base every statement strictly on the provided material. Do not invent facts outside the text.

Study Material:
"""
${context}
"""`;

    const raw = await generateText(prompt, { json: true });
    const parsed = parseJsonResponse(raw);

    if (typeof parsed.summary !== 'string' || !parsed.summary.trim()) {
      throw new AppError('AI summary response was incomplete.', 502);
    }

    const keyPoints = Array.isArray(parsed.keyPoints)
      ? parsed.keyPoints.map((p) => String(p).trim()).filter(Boolean)
      : [];

    const definitions = Array.isArray(parsed.definitions)
      ? parsed.definitions
          .filter((d) => d && typeof d.term === 'string' && typeof d.definition === 'string')
          .map((d) => ({ term: d.term.trim(), definition: d.definition.trim() }))
          .filter((d) => d.term && d.definition)
      : [];

    const examNotes = Array.isArray(parsed.examNotes)
      ? parsed.examNotes.map((n) => String(n).trim()).filter(Boolean)
      : [];

    return {
      summary: parsed.summary.trim(),
      keyPoints,
      definitions,
      examNotes,
    };
  }

  async function generateKeyPointsAndConcepts(documentText, title) {
    const { context } = prepareDocumentContext(documentText);
    const prompt = `You are an expert academic tutor. Extract key learning points and explain difficult concepts from "${title}". Return ONLY valid JSON:
{
  "keyPoints": ["6 to 10 essential takeaways"],
  "difficultConcepts": [{"concept": "Concept name", "explanation": "Simple, student-friendly explanation grounded in the text"}]
}

Study Material:
"""
${context}
"""`;

    const raw = await generateText(prompt, { json: true });
    const parsed = parseJsonResponse(raw);

    if (!Array.isArray(parsed.keyPoints) || parsed.keyPoints.length === 0) {
      throw new AppError('AI failed to extract key points.', 502);
    }

    return {
      keyPoints: parsed.keyPoints.map((k) => String(k).trim()).filter(Boolean),
      difficultConcepts: Array.isArray(parsed.difficultConcepts)
        ? parsed.difficultConcepts
            .filter((c) => c && c.concept && c.explanation)
            .map((c) => ({ concept: String(c.concept).trim(), explanation: String(c.explanation).trim() }))
        : [],
    };
  }

  async function answerDocumentQuestion(documentText, title, historyMessages, question) {
    const { context } = prepareDocumentContext(documentText);
    const recentHistory = (historyMessages || [])
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content}`)
      .join('\n');

    const prompt = `You are Snap & Study, a helpful AI study tutor.
Answer the student's question strictly using the provided study material titled "${title}".
Rules:
1. Ground every claim in the study material below.
2. If the answer is not present or cannot be inferred from the provided material, state clearly: "This information is not available in the uploaded document." Do not invent document-specific details.
3. Keep the explanation clear, accurate, and student-friendly.

Study Material:
"""
${context}
"""

${recentHistory ? `Recent Conversation:\n${recentHistory}\n` : ''}
Student Question: ${question}`;

    return generateText(prompt, { json: false });
  }

  async function generateDocumentQuiz(documentText, title, { difficulty = 'medium', numQuestions = 5 }) {
    const { context } = prepareDocumentContext(documentText);
    const prompt = `You are an academic assessment generator. Create ${numQuestions} multiple-choice questions at "${difficulty}" difficulty based strictly on the study material titled "${title}".

Return ONLY valid JSON with this exact schema:
{
  "questions": [
    {
      "question": "Clear question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "explanation": "Brief explanation referencing the study material",
      "difficulty": "${difficulty}"
    }
  ]
}

Rules:
- "options" MUST have exactly 4 distinct string choices.
- "correctAnswer" MUST be an integer index (0, 1, 2, or 3) corresponding to the correct option.
- Generate exactly ${numQuestions} questions.

Study Material:
"""
${context}
"""`;

    const raw = await generateText(prompt, { json: true });
    const parsed = parseJsonResponse(raw);

    if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      throw new AppError('AI failed to generate valid quiz questions.', 502);
    }

    const validated = parsed.questions
      .filter(
        (q) =>
          q &&
          typeof q.question === 'string' &&
          Array.isArray(q.options) &&
          q.options.length === 4 &&
          Number.isInteger(q.correctAnswer) &&
          q.correctAnswer >= 0 &&
          q.correctAnswer <= 3
      )
      .slice(0, numQuestions)
      .map((q) => ({
        question: q.question.trim(),
        options: q.options.map((opt) => String(opt).trim()),
        correctAnswer: q.correctAnswer,
        explanation: String(q.explanation || 'Refer to the study material for details.').trim(),
        difficulty: ['easy', 'medium', 'hard'].includes(q.difficulty) ? q.difficulty : difficulty,
      }));

    if (validated.length === 0) {
      throw new AppError('AI returned malformed quiz questions. Please try again.', 502);
    }

    return validated;
  }

  return {
    generateDocumentSummary,
    generateKeyPointsAndConcepts,
    answerDocumentQuestion,
    generateDocumentQuiz,
  };
}

export const geminiService = createGeminiService();
