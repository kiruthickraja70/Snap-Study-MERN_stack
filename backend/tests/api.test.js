import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../app.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorMiddleware.js';

// Ensure test JWT secret is set if not provided in env
if (!env.jwtSecret || env.jwtSecret.length < 16) {
  env.jwtSecret = 'test_jwt_secret_for_snap_and_study_12345';
}

const TEST_MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/snap_and_study_test';

let shouldFailAi = false;

const mockAiService = {
  async generateDocumentSummary(text, title) {
    if (shouldFailAi) {
      throw new AppError('Gemini API rate limit exceeded.', 429);
    }
    return {
      summary: `Concise summary of ${title} (${text.length} chars).`,
      keyPoints: ['Point 1 from document', 'Point 2 from document'],
      definitions: [{ term: 'Photosynthesis', definition: 'Process plants use to convert light.' }],
      examNotes: ['Review the light-dependent reactions.'],
    };
  },
  async generateKeyPointsAndConcepts() {
    if (shouldFailAi) {
      throw new AppError('Gemini API error.', 502);
    }
    return {
      keyPoints: ['Key takeaway A', 'Key takeaway B'],
      difficultConcepts: [{ concept: 'Calvin Cycle', explanation: 'Light-independent carbon fixation.' }],
    };
  },
  async answerDocumentQuestion(_text, _title, _history, question) {
    if (shouldFailAi) {
      throw new AppError('Gemini API error.', 502);
    }
    return `Grounded answer for: ${question}`;
  },
  async generateDocumentQuiz(_text, _title, { difficulty, numQuestions }) {
    if (shouldFailAi) {
      throw new AppError('Gemini API error.', 502);
    }
    return Array.from({ length: numQuestions }, (_, i) => ({
      question: `Sample question ${i + 1}?`,
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      correctAnswer: i % 4,
      explanation: `Explanation for question ${i + 1}.`,
      difficulty,
    }));
  },
};

const app = createApp({ aiService: mockAiService });

describe('Snap & Study Backend API', () => {
  let tokenA = '';
  let tokenB = '';
  let docIdA = '';
  let quizIdA = '';
  let tempTxtPath = '';

  before(async () => {
    await mongoose.connect(TEST_MONGO_URI);
    await mongoose.connection.dropDatabase();

    tempTxtPath = path.join(os.tmpdir(), `snap_study_test_${Date.now()}.txt`);
    await fs.writeFile(
      tempTxtPath,
      'Photosynthesis is the process by which green plants convert sunlight into chemical energy using chlorophyll.'
    );
  });

  after(async () => {
    await fs.unlink(tempTxtPath).catch(() => {});
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('rejects unauthenticated access to protected endpoints', async () => {
    const res = await request(app).get('/api/documents');
    assert.equal(res.status, 401);
  });

  it('registers two users and logs in', async () => {
    const regA = await request(app).post('/api/auth/register').send({
      name: 'Alice Student',
      email: 'alice@example.com',
      password: 'Password123!',
    });
    assert.equal(regA.status, 201);
    assert.ok(regA.body.token);
    tokenA = regA.body.token;

    const regB = await request(app).post('/api/auth/register').send({
      name: 'Bob Student',
      email: 'bob@example.com',
      password: 'Password123!',
    });
    assert.equal(regB.status, 201);
    tokenB = regB.body.token;

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'WrongPassword!',
    });
    assert.equal(badLogin.status, 401);
  });

  it('uploads a TXT document, extracts text, and enforces ownership', async () => {
    const uploadRes = await request(app)
      .post('/api/documents/upload')
      .set('Authorization', `Bearer ${tokenA}`)
      .field('title', 'Biology Notes')
      .field('subject', 'Biology')
      .attach('file', tempTxtPath);

    assert.equal(uploadRes.status, 201);
    assert.equal(uploadRes.body.document.title, 'Biology Notes');
    assert.equal(uploadRes.body.document.fileType, 'txt');
    docIdA = uploadRes.body.document._id;

    // User B cannot view User A's document
    const forbiddenDoc = await request(app)
      .get(`/api/documents/${docIdA}`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(forbiddenDoc.status, 404);
  });

  it('propagates Gemini AI errors without faking success', async () => {
    shouldFailAi = true;
    const res = await request(app)
      .post(`/api/ai/summary/${docIdA}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(res.status, 429);
    shouldFailAi = false;
  });

  it('generates summary, handles chat, and calculates quiz score server-side', async () => {
    const sumRes = await request(app)
      .post(`/api/ai/summary/${docIdA}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(sumRes.status, 201);
    assert.ok(sumRes.body.summary.summary.includes('Biology Notes'));

    const chatRes = await request(app)
      .post(`/api/ai/chat/${docIdA}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ message: 'What is photosynthesis?' });
    assert.equal(chatRes.status, 200);
    assert.equal(chatRes.body.messages.length, 2);

    const quizRes = await request(app)
      .post(`/api/quizzes/generate/${docIdA}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ difficulty: 'easy', numQuestions: 4 });
    assert.equal(quizRes.status, 201);
    assert.equal(quizRes.body.quiz.questions.length, 4);
    assert.equal(quizRes.body.quiz.questions[0].correctAnswer, undefined);
    quizIdA = quizRes.body.quiz._id;

    // Correct answers in mock are [0, 1, 2, 3]; submit [0, 1, 0, 0] -> score 2
    const submitRes = await request(app)
      .post(`/api/quizzes/${quizIdA}/submit`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ answers: [0, 1, 0, 0] });
    assert.equal(submitRes.status, 200);
    assert.equal(submitRes.body.quiz.score, 2);
    assert.equal(submitRes.body.quiz.questions[0].correctAnswer, 0);
  });
});
