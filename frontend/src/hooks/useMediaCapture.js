import { useRef, useState, useCallback, useEffect } from 'react';

const FRAME_INTERVAL_MS  = 500;   // Capture a frame every 500ms
const AUDIO_CHUNK_MS     = 1000;  // Send audio chunk every 1s

/**
 * useMediaCapture
 * Manages webcam + microphone access, captures frames & audio,
 * and streams them to the backend via the provided emit callbacks.
 */
export function useMediaCapture({ emitFrame, emitAudio, enabled = true }) {
  const videoRef     = useRef(null);
  const canvasRef    = useRef(null);
  const streamRef    = useRef(null);
  const recorderRef  = useRef(null);
  const frameTimer   = useRef(null);

  const [isCapturing, setIsCapturing] = useState(false);
  const [cameraError, setCameraError]  = useState(null);
  const [audioLevel,  setAudioLevel]   = useState(0);

  // ── Audio level monitor ────────────────────────────────────
  const audioCtxRef    = useRef(null);
  const analyserRef    = useRef(null);
  const animFrameRef   = useRef(null);

  const startAudioMonitor = useCallback((stream) => {
    const ctx = new AudioContext();
    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    src.connect(analyser);
    audioCtxRef.current  = ctx;
    analyserRef.current  = analyser;

    const buf = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      analyser.getByteFrequencyData(buf);
      const avg = buf.reduce((a, b) => a + b, 0) / buf.length;
      setAudioLevel(Math.round((avg / 255) * 100));
      animFrameRef.current = requestAnimationFrame(tick);
    };
    tick();
  }, []);

  // ── Start capture ──────────────────────────────────────────
  const startCapture = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user', frameRate: 15 },
        audio: { sampleRate: 16000, channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      startAudioMonitor(stream);

      // ── Frame capture loop ────────────────────────────────
      if (emitFrame) {
        const canvas = canvasRef.current || document.createElement('canvas');
        canvas.width  = 320;
        canvas.height = 240;

        frameTimer.current = setInterval(() => {
          if (!videoRef.current) return;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
          const b64 = canvas.toDataURL('image/jpeg', 0.6).split(',')[1];
          emitFrame(b64);
        }, FRAME_INTERVAL_MS);
      }

      // ── Audio chunk recording ─────────────────────────────
      if (emitAudio && window.MediaRecorder) {
        const audioStream = new MediaStream(stream.getAudioTracks());
        const recorder = new MediaRecorder(audioStream, { mimeType: 'audio/webm' });

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            const reader = new FileReader();
            reader.onloadend = () => {
              const b64 = reader.result.split(',')[1];
              emitAudio(b64, 16000);
            };
            reader.readAsDataURL(e.data);
          }
        };

        recorder.start(AUDIO_CHUNK_MS);
        recorderRef.current = recorder;
      }

      setIsCapturing(true);
      setCameraError(null);
    } catch (err) {
      console.error('[MediaCapture] Error:', err);
      setCameraError(err.message);
    }
  }, [emitFrame, emitAudio, startAudioMonitor]);

  // ── Stop capture ───────────────────────────────────────────
  const stopCapture = useCallback(() => {
    clearInterval(frameTimer.current);

    recorderRef.current?.stop();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    cancelAnimationFrame(animFrameRef.current);
    audioCtxRef.current?.close();

    if (videoRef.current) videoRef.current.srcObject = null;

    setIsCapturing(false);
    setAudioLevel(0);
  }, []);

  useEffect(() => {
    if (enabled) startCapture();
    return () => stopCapture();
  }, [enabled]);

  return {
    videoRef,
    canvasRef,
    isCapturing,
    cameraError,
    audioLevel,
    startCapture,
    stopCapture,
  };
}
