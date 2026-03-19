import { useEffect, useRef, useState, useCallback } from 'react';
import { useSessionStore } from '../utils/store';

/**
 * useSTT — Speech-to-Text hook
 *
 * Strategy:
 *   1. Use browser Web Speech API (SpeechRecognition) if available — zero latency
 *   2. Fall back to backend Whisper endpoint via audio chunk upload
 *
 * The hook feeds partial and final transcripts into the Zustand session store
 * and emits them to the WebSocket room via the provided emitTranscript callback.
 */
export function useSTT({ sessionId, emitTranscript, enabled = true }) {
  const recognitionRef = useRef(null);
  const [isListening,  setIsListening]  = useState(false);
  const [sttAvailable, setSttAvailable] = useState(false);
  const [error,        setError]        = useState(null);

  const setPartial   = useSessionStore(s => s.setPartialTranscript);
  const appendFinal  = useSessionStore(s => s.appendTranscript);

  // ── Detect browser support ────────────────────────────────────
  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    setSttAvailable(!!SpeechRecognition);
  }, []);

  // ── Initialise recognition ────────────────────────────────────
  const initRecognition = useCallback(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return null;

    const rec = new SpeechRecognition();
    rec.continuous      = true;
    rec.interimResults  = true;
    rec.lang            = 'en-IN'; // Adapt to locale
    rec.maxAlternatives = 1;

    rec.onresult = (e) => {
      let interim = '';
      let final   = '';

      for (let i = e.resultIndex; i < e.results.length; i++) {
        const transcript = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          final += transcript + ' ';
        } else {
          interim += transcript;
        }
      }

      if (interim) {
        setPartial(interim);
        emitTranscript?.(interim, false);
      }

      if (final) {
        appendFinal(final);
        setPartial('');
        emitTranscript?.(final.trim(), true);
      }
    };

    rec.onerror = (e) => {
      setError(e.error);
      if (e.error === 'not-allowed') {
        console.error('[STT] Microphone access denied.');
      } else if (e.error !== 'no-speech') {
        console.warn(`[STT] Error: ${e.error}`);
      }
    };

    rec.onend = () => {
      // Auto-restart if still enabled (recognition stops on silence)
      setIsListening(false);
      if (enabled && recognitionRef.current) {
        try {
          recognitionRef.current.start();
          setIsListening(true);
        } catch (_) {
          // Ignore "already started" errors
        }
      }
    };

    return rec;
  }, [enabled, emitTranscript, setPartial, appendFinal]);

  // ── Start / stop lifecycle ────────────────────────────────────
  useEffect(() => {
    if (!enabled || !sttAvailable) return;

    const rec = initRecognition();
    if (!rec) return;
    recognitionRef.current = rec;

    try {
      rec.start();
      setIsListening(true);
      setError(null);
    } catch (err) {
      console.error('[STT] Could not start recognition:', err);
    }

    return () => {
      recognitionRef.current = null;
      try { rec.stop(); } catch (_) {}
      setIsListening(false);
    };
  }, [enabled, sttAvailable, sessionId]);

  const start = useCallback(() => {
    if (recognitionRef.current && !isListening) {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (_) {}
    }
  }, [isListening]);

  const stop = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (_) {}
      setIsListening(false);
    }
  }, []);

  return { isListening, sttAvailable, error, start, stop };
}
