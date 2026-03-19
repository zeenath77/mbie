import { useCallback, useState } from 'react';
import { sessionsAPI, analysisAPI } from '../utils/api';
import { useSessionStore, useUIStore } from '../utils/store';

/**
 * useSession
 * High-level hook that wraps all session lifecycle operations:
 * create → start → end → compute scores → fetch report
 *
 * Usage:
 *   const { createAndStart, endAndScore, loading, error } = useSession();
 */
export function useSession() {
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);

  const { setActiveSession, startTimer, stopTimer, reset } = useSessionStore();
  const addNotif = useUIStore(s => s.addNotification);

  /**
   * createAndStart
   * Creates a session record then immediately starts it.
   * Returns the created session object.
   */
  const createAndStart = useCallback(async ({ candidateId, round, interviewType }) => {
    setLoading(true);
    setError(null);
    try {
      const { session } = await sessionsAPI.create({ candidateId, round, interviewType });
      const { session: started } = await sessionsAPI.start(session._id);

      setActiveSession(started);
      startTimer();
      addNotif(`Session ${started.sessionId} started.`, 'success');
      return started;
    } catch (err) {
      const msg = err?.error || 'Failed to start session.';
      setError(msg);
      addNotif(msg, 'error');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [setActiveSession, startTimer, addNotif]);

  /**
   * endAndScore
   * Ends the active session, triggers score computation, returns results.
   */
  const endAndScore = useCallback(async (sessionId) => {
    setLoading(true);
    setError(null);
    try {
      stopTimer();

      // End the session
      await sessionsAPI.end(sessionId);

      // Compute final AI scores
      const result = await analysisAPI.computeScores(sessionId);

      addNotif('Session complete. Scores computed.', 'success');
      return result;
    } catch (err) {
      const msg = err?.error || 'Failed to end session.';
      setError(msg);
      addNotif(msg, 'error');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [stopTimer, addNotif]);

  /**
   * submitResponse
   * Saves a question response with NLP annotations to the backend.
   */
  const submitResponse = useCallback(async (sessionId, responseData) => {
    try {
      const { response } = await sessionsAPI.addResponse(sessionId, responseData);
      return response;
    } catch (err) {
      console.error('[useSession] submitResponse error:', err);
      throw err;
    }
  }, []);

  /**
   * analyzeCurrentResponse
   * Sends live transcript to backend NLP endpoint and returns chips + annotations.
   */
  const analyzeCurrentResponse = useCallback(async ({ sessionId, questionId, transcript, questionCategory }) => {
    try {
      return await analysisAPI.analyzeTranscript({ sessionId, questionId, transcript, questionCategory });
    } catch (err) {
      console.warn('[useSession] NLP analysis failed:', err);
      return null;
    }
  }, []);

  const resetSession = useCallback(() => {
    stopTimer();
    reset();
  }, [stopTimer, reset]);

  return {
    loading,
    error,
    createAndStart,
    endAndScore,
    submitResponse,
    analyzeCurrentResponse,
    resetSession,
  };
}
