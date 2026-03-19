const { v4: uuid } = require('uuid');
const Session   = require('../models/Session');
const Candidate = require('../models/Candidate');
const logger    = require('../config/logger');

// ─── Helpers ──────────────────────────────────────────────────
const asyncHandler = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const err = (msg, code = 400) => Object.assign(new Error(msg), { statusCode: code });

// ─── GET /api/sessions ────────────────────────────────────────
exports.getSessions = asyncHandler(async (req, res) => {
  const { status, candidate, page = 1, limit = 20, sort = '-createdAt' } = req.query;
  const query = {};

  // Interviewers only see their own sessions; admins see all
  if (req.user.role !== 'admin') query.interviewer = req.user._id;
  if (status)    query.status    = status;
  if (candidate) query.candidate = candidate;

  const total    = await Session.countDocuments(query);
  const sessions = await Session.find(query)
    .populate('candidate', 'firstName lastName email role')
    .populate('interviewer', 'name email')
    .sort(sort)
    .skip((page - 1) * limit)
    .limit(parseInt(limit));

  res.json({ sessions, total, page: +page, pages: Math.ceil(total / limit) });
});

// ─── GET /api/sessions/:id ────────────────────────────────────
exports.getSession = asyncHandler(async (req, res) => {
  const session = await Session.findById(req.params.id)
    .populate('candidate')
    .populate('interviewer', 'name email');

  if (!session) throw err('Session not found', 404);
  res.json({ session });
});

// ─── POST /api/sessions ───────────────────────────────────────
exports.createSession = asyncHandler(async (req, res) => {
  const { candidateId, round, interviewType, scheduledAt, notes } = req.body;

  if (!candidateId) throw err('candidateId is required');

  const candidate = await Candidate.findById(candidateId);
  if (!candidate) throw err('Candidate not found', 404);

  const session = await Session.create({
    sessionId:     uuid(),
    candidate:     candidateId,
    interviewer:   req.user._id,
    round:         round        || 'Round 1',
    interviewType: interviewType || 'mixed',
    scheduledAt,
    notes,
    status: 'scheduled',
  });

  // Link session to candidate
  await Candidate.findByIdAndUpdate(candidateId, {
    $push: { sessions: session._id },
    $inc:  { 'aggregateProfile.totalSessions': 1 },
  });

  logger.info(`Session created: ${session.sessionId} for candidate ${candidate.fullName}`);
  res.status(201).json({ session });
});

// ─── PUT /api/sessions/:id ────────────────────────────────────
exports.updateSession = asyncHandler(async (req, res) => {
  const allowed = ['round', 'interviewType', 'notes', 'tags', 'status'];
  const updates = Object.fromEntries(
    Object.entries(req.body).filter(([k]) => allowed.includes(k))
  );

  const session = await Session.findByIdAndUpdate(req.params.id, updates, {
    new: true, runValidators: true,
  });

  if (!session) throw err('Session not found', 404);
  res.json({ session });
});

// ─── DELETE /api/sessions/:id ─────────────────────────────────
exports.deleteSession = asyncHandler(async (req, res) => {
  const session = await Session.findByIdAndDelete(req.params.id);
  if (!session) throw err('Session not found', 404);

  // Remove from candidate
  await Candidate.findByIdAndUpdate(session.candidate, {
    $pull: { sessions: session._id },
    $inc:  { 'aggregateProfile.totalSessions': -1 },
  });

  res.json({ message: 'Session deleted.' });
});

// ─── POST /api/sessions/:id/start ────────────────────────────
exports.startSession = asyncHandler(async (req, res) => {
  const session = await Session.findById(req.params.id);
  if (!session) throw err('Session not found', 404);
  if (session.status === 'active') throw err('Session is already active');

  session.status    = 'active';
  session.startedAt = new Date();
  await session.save();

  // Broadcast to socket room
  const io = req.app.get('io');
  io?.to(`session:${session.sessionId}`).emit('session_started', {
    sessionId: session.sessionId,
    startedAt: session.startedAt,
  });

  logger.info(`Session started: ${session.sessionId}`);
  res.json({ session });
});

// ─── POST /api/sessions/:id/end ──────────────────────────────
exports.endSession = asyncHandler(async (req, res) => {
  const session = await Session.findById(req.params.id);
  if (!session) throw err('Session not found', 404);

  session.status          = 'completed';
  session.endedAt         = new Date();
  session.durationSeconds = Math.round(
    (session.endedAt - (session.startedAt || session.endedAt)) / 1000
  );
  await session.save();

  const io = req.app.get('io');
  io?.to(`session:${session.sessionId}`).emit('session_ended', {
    sessionId:       session.sessionId,
    endedAt:         session.endedAt,
    durationSeconds: session.durationSeconds,
  });

  logger.info(`Session ended: ${session.sessionId} (${session.durationSeconds}s)`);
  res.json({ session });
});

// ─── GET /api/sessions/:id/signals ───────────────────────────
exports.getSessionSignals = asyncHandler(async (req, res) => {
  const session = await Session.findById(req.params.id).select('signalHistory sessionId');
  if (!session) throw err('Session not found', 404);
  res.json({ signals: session.signalHistory });
});

// ─── POST /api/sessions/:id/signals ──────────────────────────
exports.postSignalSnapshot = asyncHandler(async (req, res) => {
  const {
    vocalConfidence, eyeContact, stressLevel, authenticityIndex,
    wpm, fillerRate, dominantEmotion, emotionBreakdown, blinkRate,
  } = req.body;

  const snapshot = {
    timestamp: new Date(),
    vocalConfidence, eyeContact, stressLevel, authenticityIndex,
    wpm, fillerRate, dominantEmotion, emotionBreakdown, blinkRate,
  };

  const session = await Session.findByIdAndUpdate(
    req.params.id,
    { $push: { signalHistory: snapshot } },
    { new: true }
  );
  if (!session) throw err('Session not found', 404);

  // Broadcast to room
  const io = req.app.get('io');
  io?.to(`session:${session.sessionId}`).emit('signal_update', snapshot);

  res.status(201).json({ snapshot });
});

// ─── POST /api/sessions/:id/responses ────────────────────────
exports.addQuestionResponse = asyncHandler(async (req, res) => {
  const {
    questionId, questionText, category, transcript,
    nlpAnnotations, signalsAtResponse, responseLatencyMs, durationMs, score,
  } = req.body;

  const response = {
    questionId, questionText, category, transcript,
    nlpAnnotations, signalsAtResponse, responseLatencyMs, durationMs, score,
  };

  const session = await Session.findByIdAndUpdate(
    req.params.id,
    { $push: { responses: response } },
    { new: true }
  );
  if (!session) throw err('Session not found', 404);

  logger.info(`Response added to session ${session.sessionId}: Q=${questionId}`);
  res.status(201).json({ response: session.responses.at(-1) });
});
