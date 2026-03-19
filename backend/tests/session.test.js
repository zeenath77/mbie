/**
 * tests/session.test.js
 * Integration tests for session API routes.
 * Run with: npm test
 */

const request = require('supertest');
const mongoose = require('mongoose');
const { app } = require('../server');
const User      = require('../models/User');
const Candidate = require('../models/Candidate');
const Session   = require('../models/Session');

let authToken;
let testCandidate;
let testSession;

// ─── Setup ────────────────────────────────────────────────────────────────────
beforeAll(async () => {
  // Use a separate test DB
  const uri = process.env.MONGODB_URI_TEST || 'mongodb://localhost:27017/mbie_test';
  await mongoose.connect(uri);

  // Create test user
  const user = await User.create({
    name: 'Test Interviewer',
    email: 'test@mbie.dev',
    password: 'Test@1234',
    role: 'interviewer',
  });

  // Login to get token
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: 'test@mbie.dev', password: 'Test@1234' });

  authToken = res.body.token;

  // Create test candidate
  testCandidate = await Candidate.create({
    firstName: 'Test',
    lastName:  'Candidate',
    email:     'candidate@test.dev',
    role:       'Product Manager',
    yearsOfExp: 4,
  });
});

afterAll(async () => {
  await User.deleteMany({});
  await Candidate.deleteMany({});
  await Session.deleteMany({});
  await mongoose.disconnect();
});

// ─── Auth tests ───────────────────────────────────────────────────────────────
describe('POST /api/auth/login', () => {
  it('returns a JWT on valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@mbie.dev', password: 'Test@1234' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe('test@mbie.dev');
  });

  it('returns 401 on invalid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@mbie.dev', password: 'wrongpassword' });

    expect(res.status).toBe(401);
  });
});

// ─── Session CRUD ─────────────────────────────────────────────────────────────
describe('Sessions API', () => {
  it('GET /api/sessions — returns empty list initially', async () => {
    const res = await request(app)
      .get('/api/sessions')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.sessions)).toBe(true);
  });

  it('POST /api/sessions — creates a session', async () => {
    const res = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        candidateId:   testCandidate._id.toString(),
        round:         'Round 1',
        interviewType: 'mixed',
      });

    expect(res.status).toBe(201);
    expect(res.body.session).toHaveProperty('sessionId');
    expect(res.body.session.status).toBe('scheduled');
    testSession = res.body.session;
  });

  it('POST /api/sessions/:id/start — starts session', async () => {
    const res = await request(app)
      .post(`/api/sessions/${testSession._id}/start`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.session.status).toBe('active');
    expect(res.body.session.startedAt).toBeTruthy();
  });

  it('POST /api/sessions/:id/signals — stores signal snapshot', async () => {
    const res = await request(app)
      .post(`/api/sessions/${testSession._id}/signals`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        vocalConfidence:  78,
        eyeContact:       84,
        stressLevel:      32,
        authenticityIndex: 90,
        wpm:              142,
        dominantEmotion:  'confident',
      });

    expect(res.status).toBe(201);
    expect(res.body.snapshot.vocalConfidence).toBe(78);
  });

  it('POST /api/sessions/:id/responses — adds a question response', async () => {
    const res = await request(app)
      .post(`/api/sessions/${testSession._id}/responses`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        questionId:   'q1',
        questionText: 'Tell me about a challenge you overcame.',
        category:     'behavioral',
        transcript:   'At my last company, I led a team through a critical outage...',
        score:        82,
      });

    expect(res.status).toBe(201);
    expect(res.body.response.questionId).toBe('q1');
  });

  it('POST /api/sessions/:id/end — ends session', async () => {
    const res = await request(app)
      .post(`/api/sessions/${testSession._id}/end`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.session.status).toBe('completed');
    expect(res.body.session.endedAt).toBeTruthy();
    expect(res.body.session.durationSeconds).toBeGreaterThanOrEqual(0);
  });

  it('GET /api/sessions/:id — retrieves full session', async () => {
    const res = await request(app)
      .get(`/api/sessions/${testSession._id}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.session.signalHistory).toHaveLength(1);
    expect(res.body.session.responses).toHaveLength(1);
  });
});

// ─── Analysis API ─────────────────────────────────────────────────────────────
describe('Analysis API', () => {
  it('POST /api/analysis/transcript — returns NLP annotations', async () => {
    const res = await request(app)
      .post('/api/analysis/transcript')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        sessionId:        testSession._id,
        questionId:       'q1',
        transcript:       'At Flipkart in Q3 2022, I led a 6-week same-day delivery launch. We achieved 94% SLA adherence.',
        questionCategory: 'behavioral',
      });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('sentimentScore');
    expect(res.body).toHaveProperty('starStructure');
    expect(typeof res.body.narrativeCoherence).toBe('number');
  });
});

// ─── Health check ─────────────────────────────────────────────────────────────
describe('Health', () => {
  it('GET /health — returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
