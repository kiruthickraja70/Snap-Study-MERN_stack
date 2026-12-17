import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createGeminiService } from '../services/geminiService.js';

const baseConfig = () => ({
  geminiApiKey: 'test-valid-key',
  geminiModel: 'gemini-3.5-flash-lite',
  geminiFallbackModel: 'gemini-4-hydrogen',
  geminiTimeoutMs: 5000,
  geminiMaxRetries: 2,
});

const noopSleep = async () => {};

describe('geminiService retry, fallback, and error handling', () => {
  it('retries 503 UNAVAILABLE with exponential backoff and succeeds', async () => {
    let calls = 0;
    const sleepCalls = [];
    const service = createGeminiService({
      getConfig: baseConfig,
      sleep: async (ms) => sleepCalls.push(ms),
      clientFactory: () => ({
        models: {
          async generateContent() {
            calls += 1;
            if (calls < 3) {
              const err = new Error('This model is currently experiencing high demand.');
              err.status = 503;
              throw err;
            }
            return { text: 'Answer from study material.' };
          },
        },
      }),
    });

    const answer = await service.answerDocumentQuestion(
      'Mitochondria produce ATP.',
      'Biology',
      [],
      'What do mitochondria produce?'
    );
    assert.equal(answer, 'Answer from study material.');
    assert.equal(calls, 3);
    assert.deepEqual(sleepCalls, [1000, 2000]);
  });

  it('falls back immediately to fallback model on 404 NOT_FOUND without retrying dead model', async () => {
    const modelsCalled = [];
    const service = createGeminiService({
      getConfig: baseConfig,
      sleep: noopSleep,
      clientFactory: () => ({
        models: {
          async generateContent({ model }) {
            modelsCalled.push(model);
            if (model === 'gemini-3.5-flash-lite') {
              const err = new Error('models/gemini-2.5-flash is no longer available to new users.');
              err.status = 404;
              throw err;
            }
            return {
              text: JSON.stringify({
                summary: 'Fallback summary.',
                keyPoints: ['Point 1'],
                definitions: [{ term: 'ATP', definition: 'Energy currency.' }],
                examNotes: ['Remember ATP synthesis.'],
              }),
            };
          },
        },
      }),
    });

    const result = await service.generateDocumentSummary('ATP is energy.', 'Bio');
    assert.equal(result.summary, 'Fallback summary.');
    assert.deepEqual(modelsCalled, ['gemini-3.5-flash-lite', 'gemini-4-hydrogen']);
  });

  it('falls back after exhausting 429 retries', async () => {
    const modelsCalled = [];
    const service = createGeminiService({
      getConfig: baseConfig,
      sleep: noopSleep,
      clientFactory: () => ({
        models: {
          async generateContent({ model }) {
            modelsCalled.push(model);
            if (model === 'gemini-3.5-flash-lite') {
              const err = new Error('Rate limit exceeded');
              err.status = 429;
              throw err;
            }
            return {
              text: JSON.stringify({
                questions: [
                  {
                    question: 'What is ATP?',
                    options: ['Energy', 'Lipid', 'Protein', 'DNA'],
                    correctAnswer: 0,
                    explanation: 'Text states ATP is energy.',
                    difficulty: 'easy',
                  },
                ],
              }),
            };
          },
        },
      }),
    });

    const questions = await service.generateDocumentQuiz('ATP is energy.', 'Bio', {
      difficulty: 'easy',
      numQuestions: 1,
    });
    assert.equal(questions.length, 1);
    assert.deepEqual(modelsCalled, [
      'gemini-3.5-flash-lite',
      'gemini-3.5-flash-lite',
      'gemini-3.5-flash-lite',
      'gemini-4-hydrogen',
    ]);
  });

  it('fails immediately without retrying or falling back on 401/403 invalid API key', async () => {
    let calls = 0;
    const service = createGeminiService({
      getConfig: baseConfig,
      sleep: noopSleep,
      clientFactory: () => ({
        models: {
          async generateContent() {
            calls += 1;
            const err = new Error('API key not valid.');
            err.status = 403;
            throw err;
          },
        },
      }),
    });

    await assert.rejects(
      () => service.generateKeyPointsAndConcepts('Some text', 'Title'),
      (err) => err.statusCode === 502 && err.message.includes('GEMINI_API_KEY')
    );
    assert.equal(calls, 1);
  });

  it('fails immediately on 400 invalid request without retrying', async () => {
    let calls = 0;
    const service = createGeminiService({
      getConfig: baseConfig,
      sleep: noopSleep,
      clientFactory: () => ({
        models: {
          async generateContent() {
            calls += 1;
            const err = new Error('INVALID_ARGUMENT');
            err.status = 400;
            throw err;
          },
        },
      }),
    });

    await assert.rejects(
      () => service.answerDocumentQuestion('Text', 'Title', [], 'Q?'),
      (err) => err.statusCode === 400
    );
    assert.equal(calls, 1);
  });
});
