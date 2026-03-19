/**
 * socketService.js
 * WebSocket event handlers for real-time signal streaming.
 *
 * Events (client → server):
 *   join_session       — interviewer joins a session room
 *   video_frame        — base64 frame for facial analysis
 *   audio_chunk        — PCM audio chunk for vocal analysis
 *   transcript_update  — live partial transcript from STT
 *   leave_session      — interviewer leaves
 *
 * Events (server → client):
 *   signal_update      — updated signal snapshot
 *   frame_analysis     — facial analysis result
 *   audio_analysis     — vocal feature result
 *   session_alert      — important behavioral flag
 *   error              — error message
 */

const analysisService = require('./analysisService');
const logger = require('../config/logger');

// In-memory session state (use Redis in production)
const activeSessions = new Map();

function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id}`);

    // ── Join session room ──────────────────────────────────────
    socket.on('join_session', ({ sessionId, userId, role }) => {
      socket.join(`session:${sessionId}`);
      socket.data.sessionId = sessionId;
      socket.data.userId    = userId;
      socket.data.role      = role;

      if (!activeSessions.has(sessionId)) {
        activeSessions.set(sessionId, {
          participants: [],
          signalBuffer: [],
          startedAt: Date.now(),
        });
      }

      const sess = activeSessions.get(sessionId);
      sess.participants.push({ socketId: socket.id, userId, role });

      io.to(`session:${sessionId}`).emit('participant_joined', { userId, role });
      logger.info(`User ${userId} joined session ${sessionId}`);
    });

    // ── Video frame analysis ───────────────────────────────────
    socket.on('video_frame', async ({ sessionId, frameData, timestamp }) => {
      try {
        const result = await analysisService.analyzeFrame({ sessionId, frameData, timestamp });

        // Emit back to the session room
        io.to(`session:${sessionId}`).emit('frame_analysis', result);

        // Merge into signal snapshot and emit combined update
        const sess = activeSessions.get(sessionId);
        if (sess) {
          sess.latestFrame = result;
          emitSignalUpdate(io, sessionId, sess);
        }
      } catch (err) {
        socket.emit('error', { source: 'video_frame', message: err.message });
      }
    });

    // ── Audio chunk analysis ───────────────────────────────────
    socket.on('audio_chunk', async ({ sessionId, audioData, sampleRate }) => {
      try {
        const result = await analysisService.analyzeAudioChunk({ sessionId, audioData, sampleRate });

        io.to(`session:${sessionId}`).emit('audio_analysis', result);

        const sess = activeSessions.get(sessionId);
        if (sess) {
          sess.latestAudio = result;
          emitSignalUpdate(io, sessionId, sess);
        }
      } catch (err) {
        socket.emit('error', { source: 'audio_chunk', message: err.message });
      }
    });

    // ── Partial transcript ─────────────────────────────────────
    socket.on('transcript_update', ({ sessionId, partial, isFinal }) => {
      io.to(`session:${sessionId}`).emit('transcript_update', { partial, isFinal });
    });

    // ── Session alert (e.g., stress spike) ────────────────────
    socket.on('trigger_alert', ({ sessionId, alertType, payload }) => {
      io.to(`session:${sessionId}`).emit('session_alert', { alertType, payload, ts: Date.now() });
    });

    // ── Leave session ──────────────────────────────────────────
    socket.on('leave_session', ({ sessionId }) => {
      socket.leave(`session:${sessionId}`);
      io.to(`session:${sessionId}`).emit('participant_left', { userId: socket.data.userId });
      logger.info(`User ${socket.data.userId} left session ${sessionId}`);
    });

    socket.on('disconnect', () => {
      const { sessionId, userId } = socket.data;
      if (sessionId) {
        io.to(`session:${sessionId}`).emit('participant_left', { userId });
      }
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });
}

/** Merge latest frame + audio into a combined signal update */
function emitSignalUpdate(io, sessionId, sess) {
  const frame = sess.latestFrame || {};
  const audio = sess.latestAudio || {};

  const signal = {
    timestamp:        Date.now(),
    eyeContact:       frame.gazeScore,
    dominantEmotion:  frame.dominantEmotion,
    emotionBreakdown: frame.emotions,
    authenticityIndex: frame.authenticityScore,
    blinkRate:        frame.blinkRate,
    vocalConfidence:  audio.vocalFeatures?.confidence,
    wpm:              audio.vocalFeatures?.wpm,
    fillerRate:       audio.vocalFeatures?.fillerCount,
    stressLevel:      deriveStress(frame, audio),
  };

  io.to(`session:${sessionId}`).emit('signal_update', signal);
}

function deriveStress(frame, audio) {
  const emotionStress  = frame?.emotions?.stressed  || 0;
  const vocalStress    = audio?.vocalFeatures ? (100 - (audio.vocalFeatures.confidence || 80)) : 0;
  const combined = emotionStress * 0.6 + vocalStress * 0.4;
  return Math.min(100, Math.max(0, combined));
}

module.exports = { registerSocketHandlers };
