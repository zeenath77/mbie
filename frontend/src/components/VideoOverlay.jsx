import React, { useEffect, useRef } from 'react';
import { useSessionStore } from '../utils/store';

/**
 * VideoOverlay
 * Draws live facial landmark dots + emotion label + gaze direction indicator
 * on a transparent canvas positioned over the video feed.
 */
export default function VideoOverlay({ width, height }) {
  const canvasRef = useRef(null);
  const signals   = useSessionStore(s => s.signals);
  const rafRef    = useRef(null);

  // Simulated face bounding box (in production these come from ML service)
  const faceBox = { x: 0.28, y: 0.08, w: 0.44, h: 0.78 };

  // Generate stable mock landmarks once
  const landmarksRef = useRef(
    Array.from({ length: 68 }, () => ({
      x: 0.28 + Math.random() * 0.44,
      y: 0.08 + Math.random() * 0.78,
    }))
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx    = canvas.getContext('2d');
    canvas.width  = width  || canvas.parentElement?.clientWidth  || 640;
    canvas.height = height || canvas.parentElement?.clientHeight || 240;

    const W = canvas.width;
    const H = canvas.height;

    const draw = () => {
      ctx.clearRect(0, 0, W, H);

      // ── Face bounding box ───────────────────────────────────
      const bx = faceBox.x * W;
      const by = faceBox.y * H;
      const bw = faceBox.w * W;
      const bh = faceBox.h * H;

      // Pulsing glow based on authenticity
      const auth  = signals.authenticityIndex || 85;
      const alpha = 0.3 + (auth / 100) * 0.4;
      ctx.strokeStyle = `rgba(99,179,237,${alpha})`;
      ctx.lineWidth   = 1;
      ctx.shadowBlur  = 8;
      ctx.shadowColor = 'rgba(99,179,237,0.4)';
      ctx.strokeRect(bx, by, bw, bh);
      ctx.shadowBlur = 0;

      // ── Corner accents on bounding box ──────────────────────
      const cLen = 12;
      ctx.strokeStyle = '#63b3ed';
      ctx.lineWidth   = 2;
      [[bx, by, 1, 1], [bx + bw, by, -1, 1], [bx, by + bh, 1, -1], [bx + bw, by + bh, -1, -1]]
        .forEach(([cx2, cy2, dx, dy]) => {
          ctx.beginPath();
          ctx.moveTo(cx2 + dx * cLen, cy2);
          ctx.lineTo(cx2, cy2);
          ctx.lineTo(cx2, cy2 + dy * cLen);
          ctx.stroke();
        });

      // ── Landmark dots ────────────────────────────────────────
      // Key face regions: eyes, nose, mouth, jaw
      const keyLandmarks = [
        // Left eye (6 pts)
        ...landmarksRef.current.slice(36, 42),
        // Right eye (6 pts)
        ...landmarksRef.current.slice(42, 48),
        // Nose (9 pts)
        ...landmarksRef.current.slice(27, 36),
        // Mouth (12 pts)
        ...landmarksRef.current.slice(48, 60),
        // Jaw (17 pts, sample every 3)
        ...landmarksRef.current.slice(0, 17).filter((_, i) => i % 3 === 0),
      ];

      keyLandmarks.forEach(pt => {
        ctx.beginPath();
        ctx.arc(pt.x * W, pt.y * H, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(79,209,197,0.6)';
        ctx.fill();
      });

      // ── Emotion label ────────────────────────────────────────
      const emotion = (signals.dominantEmotion || 'CONFIDENT').toUpperCase();
      const gazeState = (signals.eyeContact || 0) > 75 ? 'ENGAGED' : 'GLANCING';
      const label = `${emotion} · ${gazeState}`;

      const textX = bx + bw / 2;
      const textY = by - 10;

      ctx.font      = '9px DM Mono, monospace';
      ctx.textAlign = 'center';
      const tw = ctx.measureText(label).width;

      ctx.fillStyle = 'rgba(5,8,16,0.88)';
      ctx.beginPath();
      ctx.roundRect(textX - tw / 2 - 8, textY - 12, tw + 16, 16, 3);
      ctx.fill();

      ctx.strokeStyle = 'rgba(99,179,237,0.3)';
      ctx.lineWidth   = 0.5;
      ctx.beginPath();
      ctx.roundRect(textX - tw / 2 - 8, textY - 12, tw + 16, 16, 3);
      ctx.stroke();

      ctx.fillStyle = '#4fd1c5';
      ctx.fillText(label, textX, textY);

      // ── Gaze direction indicator ──────────────────────────────
      const gx = bx + bw / 2;
      const gy = by + bh * 0.28; // approximate eye level
      const gazeScore = (signals.eyeContact || 80) / 100;
      const lineLen   = 20 * (1 - gazeScore);

      if (lineLen > 1) {
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + lineLen, gy + lineLen * 0.3);
        ctx.strokeStyle = `rgba(246,173,85,${0.3 + (1 - gazeScore) * 0.5})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(rafRef.current);
  }, [signals, width, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    />
  );
}
