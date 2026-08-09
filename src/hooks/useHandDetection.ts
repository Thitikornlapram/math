import { useEffect, useRef, useState } from 'react';
import type { HandPoint } from '@/types';
import type {
  HandsConstructor,
  HandsInstance,
  HandsResults,
  NormalizedLandmark,
} from '@/types/mediapipe';

export interface UseHandDetectionOptions {
  /** Existing, already-playing video element (owned/streamed by Camera.tsx).
   * This hook never calls getUserMedia itself. */
  video: HTMLVideoElement | null;
  /** Pixel width to map the normalized index-tip position into. */
  screenW: number;
  /** Pixel height to map the normalized index-tip position into. */
  screenH: number;
  /** Gate processing on/off (e.g. only run during the game screen). */
  enabled?: boolean;
}

export interface UseHandDetectionResult {
  /** Pixel {x, y} of each detected hand's index-finger tip (landmark 8),
   * mirror-corrected for hit-testing against on-screen bubble positions.
   * 0 to 2 entries — MediaPipe tracks up to 2 hands. */
  handPositions: HandPoint[];
  /** True once MediaPipe Hands has initialized and the detection loop is running. */
  ready: boolean;
  /** Full 21-point landmark list per detected hand (normalized 0..1, NOT
   * mirrored), 0 to 2 entries. Intended for optional skeleton drawing. */
  landmarksList: NormalizedLandmark[][];
}

const HANDS_CDN_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands/';
const INDEX_FINGER_TIP = 8;
const HANDS_POLL_INTERVAL_MS = 100;
const MAX_NUM_HANDS = 2;

/**
 * Reads the MediaPipe `Hands` constructor injected onto `window` by the CDN
 * <script> tag (see index.html). There is no npm package installed for
 * this (by design — CDN load avoids a WASM bundling issue), so the global
 * is accessed via a narrow, single-purpose cast rather than `any`.
 */
function getHandsConstructor(): HandsConstructor | null {
  const globalHands = (window as unknown as { Hands?: HandsConstructor }).Hands;
  return globalHands ?? null;
}

/**
 * Drives MediaPipe Hands off an existing <video> element (owned by
 * Camera.tsx) and returns the live pixel positions of up to 2 hands'
 * index-finger tips.
 *
 * Frames are pumped via a manual requestAnimationFrame loop calling
 * `hands.send({ image: video })` directly on the existing video element —
 * NOT via MediaPipe's `camera_utils` Camera helper, which acquires its own
 * getUserMedia stream and would conflict with the stream Camera.tsx already
 * owns.
 */
export function useHandDetection(opts: UseHandDetectionOptions): UseHandDetectionResult {
  const { video, screenW, screenH, enabled = true } = opts;

  const [handPositions, setHandPositions] = useState<HandPoint[]>([]);
  const [ready, setReady] = useState(false);
  const [landmarksList, setLandmarksList] = useState<NormalizedLandmark[][]>([]);

  // Keep the latest screen size readable inside the onResults closure
  // without forcing a full Hands re-initialization on every window resize.
  const screenSizeRef = useRef({ screenW, screenH });
  useEffect(() => {
    screenSizeRef.current = { screenW, screenH };
  }, [screenW, screenH]);

  useEffect(() => {
    if (!video || !enabled) {
      setReady(false);
      setHandPositions([]);
      setLandmarksList([]);
      return;
    }

    // Re-bind to a fresh const so TypeScript's null-narrowing above is
    // guaranteed to hold inside the nested closures below (a plain
    // destructured/aliased const from the effect closure isn't always
    // re-narrowed across function-declaration boundaries).
    const videoEl: HTMLVideoElement = video;

    let cancelled = false;
    let rafId: number | null = null;
    let pollTimer: number | null = null;
    let sending = false;
    let handsInstance: HandsInstance | null = null;

    function onResults(results: HandsResults): void {
      if (cancelled) return;

      const hands = results.multiHandLandmarks ?? [];
      const { screenW: w, screenH: h } = screenSizeRef.current;

      // Mirror flip: video/canvas are CSS-mirrored (-scale-x-100), so
      // normalized x must be flipped to line up with on-screen elements.
      const points: HandPoint[] = [];
      for (const hand of hands) {
        const tip = hand[INDEX_FINGER_TIP];
        if (!tip) continue;
        points.push({ x: (1 - tip.x) * w, y: tip.y * h });
      }

      setHandPositions(points);
      setLandmarksList(hands.length > 0 ? hands : []);
    }

    function frameLoop(): void {
      if (cancelled || !handsInstance) return;
      if (!sending && videoEl.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        sending = true;
        handsInstance
          .send({ image: videoEl })
          .catch((err: unknown) => {
            console.error('useHandDetection: hands.send failed', err);
          })
          .finally(() => {
            sending = false;
          });
      }
      rafId = window.requestAnimationFrame(frameLoop);
    }

    function init(HandsCtor: HandsConstructor): void {
      const hands = new HandsCtor({
        locateFile: (file) => `${HANDS_CDN_BASE}${file}`,
      });
      hands.setOptions({
        maxNumHands: MAX_NUM_HANDS,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      hands.onResults(onResults);

      handsInstance = hands;
      setReady(true);
      rafId = window.requestAnimationFrame(frameLoop);
    }

    // The CDN <script> tags in index.html are plain (non-module, non-async)
    // so `window.Hands` should already exist by the time React mounts.
    // Poll briefly regardless, to tolerate slow networks / dev throttling.
    function waitForHands(): void {
      if (cancelled) return;
      const HandsCtor = getHandsConstructor();
      if (HandsCtor) {
        init(HandsCtor);
        return;
      }
      pollTimer = window.setTimeout(waitForHands, HANDS_POLL_INTERVAL_MS);
    }

    waitForHands();

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (pollTimer !== null) window.clearTimeout(pollTimer);
      handsInstance?.close();
      setReady(false);
      setHandPositions([]);
      setLandmarksList([]);
    };
  }, [video, enabled]);

  return { handPositions, ready, landmarksList };
}
