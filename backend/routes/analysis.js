const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { protect } = require('../middleware/auth');
const analysisService = require('../services/analysisService');

// ─── Multer storage ───────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, process.env.UPLOAD_DIR || './uploads'),
  filename:    (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${req.params.sessionId || 'tmp'}-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: (parseInt(process.env.MAX_FILE_SIZE_MB) || 50) * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /webm|mp4|ogg|wav|mp3|m4a/;
    if (allowed.test(path.extname(file.originalname).toLowerCase())) {
      cb(null, true);
    } else {
      cb(new Error('Only audio/video files are allowed.'));
    }
  },
});

/**
 * POST /api/analysis/frame
 * Accept a base64 video frame → facial landmarks + emotion + gaze
 */
router.post('/frame', protect, async (req, res, next) => {
  try {
    const { sessionId, frameData, timestamp } = req.body;
    if (!frameData) return res.status(400).json({ error: 'frameData required.' });

    const result = await analysisService.analyzeFrame({ sessionId, frameData, timestamp });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/analysis/audio-chunk
 * Accept base64 PCM chunk → STT + vocal features
 */
router.post('/audio-chunk', protect, async (req, res, next) => {
  try {
    const { sessionId, audioData, sampleRate } = req.body;
    if (!audioData) return res.status(400).json({ error: 'audioData required.' });

    const result = await analysisService.analyzeAudioChunk({ sessionId, audioData, sampleRate });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/analysis/transcript
 * NLP analysis on a completed response transcript
 */
router.post('/transcript', protect, async (req, res, next) => {
  try {
    const { sessionId, questionId, transcript, questionCategory } = req.body;
    if (!transcript) return res.status(400).json({ error: 'transcript required.' });

    const result = await analysisService.analyzeTranscript({
      sessionId, questionId, transcript, questionCategory,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/analysis/session/:sessionId/compute-scores
 * Compute final competency scores + verdict for a completed session
 */
router.post('/session/:sessionId/compute-scores', protect, async (req, res, next) => {
  try {
    const result = await analysisService.computeFinalScores(req.params.sessionId);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/analysis/upload-recording/:sessionId
 * Upload full audio/video recording for post-hoc analysis
 */
router.post(
  '/upload-recording/:sessionId',
  protect,
  upload.single('recording'),
  async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

      const result = await analysisService.processRecording({
        sessionId: req.params.sessionId,
        filePath: req.file.path,
        fileType: req.file.mimetype,
      });

      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
