import { useEffect } from 'react';
import type { NormalizedLandmark } from '@/types/mediapipe';

export interface HandTrackerProps {
  /** Full 21-point landmark list per detected hand (normalized 0..1), 0 to
   * 2 entries. From useHandDetection(). */
  landmarksList: NormalizedLandmark[][];
  /** Overlay canvas to draw onto — pass the same ref given to Camera's
   * `canvasRef` prop so the skeleton renders on top of the video feed. */
  canvasRef: React.RefObject<HTMLCanvasElement>;
  /** Whether to draw the skeleton overlay at all. Default true. */
  show?: boolean;
}

/** Standard 21-point MediaPipe hand skeleton connections (bone pairs). */
const HAND_CONNECTIONS: readonly (readonly [number, number])[] = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index finger
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle finger
  [5, 9], [9, 10], [10, 11], [11, 12],
  // Ring finger
  [9, 13], [13, 14], [14, 15], [15, 16],
  // Pinky
  [13, 17], [17, 18], [18, 19], [19, 20],
  // Palm base
  [0, 17],
];

const INDEX_FINGER_TIP = 8;

/**
 * Draws every detected hand's skeleton (+ a highlighted index-finger-tip
 * dot each) onto an existing canvas. Renders nothing itself (returns null)
 * — all output is imperative canvas 2D drawing, kept in sync via useEffect.
 */
function HandTracker({ landmarksList, canvasRef, show = true }: HandTrackerProps) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!show || landmarksList.length === 0) return;

    // IMPORTANT: this canvas is already visually mirrored via the CSS
    // `-scale-x-100` class applied in Camera.tsx, so we draw here in plain
    // normalized*canvasSize coordinates WITHOUT flipping X ourselves — the
    // CSS transform does that for us. This is a *different* coordinate
    // space from `handPositions` in useHandDetection, which DOES flip X,
    // because that value is used for game-logic hit-testing against
    // on-screen (already-mirrored) bubble positions rather than for
    // drawing here.
    const w = canvas.width;
    const h = canvas.height;

    for (const landmarks of landmarksList) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.8)';
      ctx.beginPath();
      for (const [a, b] of HAND_CONNECTIONS) {
        const pa = landmarks[a];
        const pb = landmarks[b];
        if (!pa || !pb) continue;
        ctx.moveTo(pa.x * w, pa.y * h);
        ctx.lineTo(pb.x * w, pb.y * h);
      }
      ctx.stroke();

      landmarks.forEach((lm, i) => {
        const x = lm.x * w;
        const y = lm.y * h;
        const isTip = i === INDEX_FINGER_TIP;

        ctx.beginPath();
        ctx.arc(x, y, isTip ? 10 : 4, 0, Math.PI * 2);
        ctx.fillStyle = isTip ? 'rgba(250, 204, 21, 0.95)' : 'rgba(56, 189, 248, 0.85)';
        ctx.fill();

        if (isTip) {
          ctx.lineWidth = 2;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.stroke();
        }
      });
    }
  }, [landmarksList, show, canvasRef]);

  return null;
}

export default HandTracker;
