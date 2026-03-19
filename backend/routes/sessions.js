const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createSession,
  getSessions,
  getSession,
  startSession,
  endSession,
  updateSession,
  deleteSession,
  getSessionSignals,
  postSignalSnapshot,
  addQuestionResponse,
} = require('../controllers/sessionController');

// ─── Session CRUD ────────────────────────────────────────────
router.route('/')
  .get(protect, getSessions)
  .post(protect, authorize('admin', 'interviewer'), createSession);

router.route('/:id')
  .get(protect, getSession)
  .put(protect, authorize('admin', 'interviewer'), updateSession)
  .delete(protect, authorize('admin'), deleteSession);

// ─── Lifecycle ───────────────────────────────────────────────
router.post('/:id/start', protect, authorize('admin', 'interviewer'), startSession);
router.post('/:id/end',   protect, authorize('admin', 'interviewer'), endSession);

// ─── Signal Streaming ────────────────────────────────────────
// POST /api/sessions/:id/signals  — push a snapshot from the AI pipeline
router.route('/:id/signals')
  .get(protect, getSessionSignals)
  .post(protect, postSignalSnapshot);

// ─── Q&A ─────────────────────────────────────────────────────
// POST /api/sessions/:id/responses — submit a question response + NLP data
router.post('/:id/responses', protect, addQuestionResponse);

module.exports = router;
