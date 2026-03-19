import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useSessionStore } from '../utils/store';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

/**
 * useSocket
 * Manages the Socket.IO connection for a live interview session.
 * Automatically reconnects and cleans up on unmount.
 */
export function useSocket(sessionId, userId) {
  const socketRef  = useRef(null);
  const updateSignals = useSessionStore((s) => s.updateSignals);
  const setPartial    = useSessionStore((s) => s.setPartialTranscript);
  const appendTranscript = useSessionStore((s) => s.appendTranscript);

  useEffect(() => {
    if (!sessionId) return;

    const token = localStorage.getItem('mbie_token');
    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.info(`[Socket] Connected: ${socket.id}`);
      socket.emit('join_session', { sessionId, userId, role: 'interviewer' });
    });

    // ── Live signal updates from backend ────────────────────
    socket.on('signal_update', (data) => {
      updateSignals(data);
    });

    // ── Facial analysis results ──────────────────────────────
    socket.on('frame_analysis', (data) => {
      updateSignals({
        eyeContact:        data.gazeScore,
        dominantEmotion:   data.dominantEmotion,
        emotionBreakdown:  data.emotions,
        authenticityIndex: data.authenticityScore,
        blinkRate:         data.blinkRate,
      });
    });

    // ── Vocal analysis results ───────────────────────────────
    socket.on('audio_analysis', (data) => {
      const v = data.vocalFeatures || {};
      updateSignals({
        vocalConfidence: v.confidence,
        wpm:             v.wpm,
        fillerRate:      v.fillerCount,
      });
    });

    // ── Live transcript ──────────────────────────────────────
    socket.on('transcript_update', ({ partial, isFinal }) => {
      if (isFinal) {
        appendTranscript(partial + ' ');
        setPartial('');
      } else {
        setPartial(partial);
      }
    });

    // ── Behavioral alerts ────────────────────────────────────
    socket.on('session_alert', (alert) => {
      console.warn('[MBIE Alert]', alert);
      // Could dispatch to UIStore notifications
    });

    socket.on('disconnect', (reason) => {
      console.warn(`[Socket] Disconnected: ${reason}`);
    });

    socket.on('connect_error', (err) => {
      console.error(`[Socket] Connection error: ${err.message}`);
    });

    return () => {
      socket.emit('leave_session', { sessionId });
      socket.disconnect();
    };
  }, [sessionId, userId]);

  // ── Emit helpers ───────────────────────────────────────────
  const emitFrame = useCallback((frameData) => {
    socketRef.current?.emit('video_frame', {
      sessionId,
      frameData,
      timestamp: Date.now(),
    });
  }, [sessionId]);

  const emitAudio = useCallback((audioData, sampleRate = 16000) => {
    socketRef.current?.emit('audio_chunk', { sessionId, audioData, sampleRate });
  }, [sessionId]);

  const emitTranscript = useCallback((partial, isFinal = false) => {
    socketRef.current?.emit('transcript_update', { sessionId, partial, isFinal });
  }, [sessionId]);

  const isConnected = () => socketRef.current?.connected || false;

  return { emitFrame, emitAudio, emitTranscript, isConnected };
}
