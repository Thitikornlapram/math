import { useEffect, useRef, useState } from 'react';
import type { Bubble, HandPosition } from '@/types';

export interface UseBubbleSelectOptions {
  /** The 3 bubbles currently on screen for the active question. */
  bubbles: Bubble[];
  /** Latest tracked index-finger-tip pixel position (or null when no hand). */
  handPos: HandPosition;
  /** Gate the selection loop on/off (e.g. only run during the game screen). */
  active: boolean;
  /** Fired exactly once when a bubble has been continuously hovered for
   * `holdMs`. Read via a ref internally, so it's always safe to pass an
   * inline closure without memoizing it. */
  onConfirm: (bubble: Bubble) => void;
  /** Continuous-hover duration required to confirm a selection. Default 2500ms. */
  holdMs?: number;
  /** Hover collision radius in pixels. Default 60. */
  radius?: number;
}

export interface UseBubbleSelectResult {
  /** id of the bubble currently under the hand cursor, or null. */
  hoveredId: string | null;
  /** 0..1 continuous-hold progress for `hoveredId`. Always 0 when hoveredId is null. */
  holdProgress: number;
}

const DEFAULT_HOLD_MS = 2500;
const DEFAULT_RADIUS = 60;

/**
 * Drives the hand-over-bubble hover + 2500ms hold-to-confirm mechanic via a
 * requestAnimationFrame loop (rather than reacting to handPos state changes
 * directly), so the hold-progress ring animates smoothly regardless of how
 * often MediaPipe emits new results.
 *
 * Latest bubbles/handPos/onConfirm are read from refs inside the rAF loop to
 * avoid stale closures. Hover + hold tracking automatically resets whenever
 * the `bubbles` array reference changes (i.e. a new question was loaded) or
 * `active` toggles off/on, and a confirm guard ensures onConfirm fires at
 * most once per hold.
 */
export function useBubbleSelect(options: UseBubbleSelectOptions): UseBubbleSelectResult {
  const {
    bubbles,
    handPos,
    active,
    onConfirm,
    holdMs = DEFAULT_HOLD_MS,
    radius = DEFAULT_RADIUS,
  } = options;

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [holdProgress, setHoldProgress] = useState(0);

  const bubblesRef = useRef(bubbles);
  const handPosRef = useRef(handPos);
  const onConfirmRef = useRef(onConfirm);
  const hoveredIdRef = useRef<string | null>(null);
  const holdStartRef = useRef<number | null>(null);
  const confirmedRef = useRef(false);

  useEffect(() => {
    bubblesRef.current = bubbles;
  }, [bubbles]);

  useEffect(() => {
    handPosRef.current = handPos;
  }, [handPos]);

  useEffect(() => {
    onConfirmRef.current = onConfirm;
  }, [onConfirm]);

  // New question (bubbles reference changed) or activation toggled: reset
  // all hover/hold tracking so stale state never leaks across rounds.
  useEffect(() => {
    hoveredIdRef.current = null;
    holdStartRef.current = null;
    confirmedRef.current = false;
    setHoveredId(null);
    setHoldProgress(0);
  }, [bubbles, active]);

  useEffect(() => {
    if (!active) return undefined;

    let rafId = 0;

    const tick = () => {
      const pos = handPosRef.current;
      const currentBubbles = bubblesRef.current;

      let nearest: Bubble | null = null;
      let nearestDist = Infinity;

      if (pos) {
        for (const bubble of currentBubbles) {
          const dist = Math.hypot(bubble.x - pos.x, bubble.y - pos.y);
          if (dist < radius && dist < nearestDist) {
            nearest = bubble;
            nearestDist = dist;
          }
        }
      }

      const nearestId = nearest ? nearest.id : null;
      const now = performance.now();

      if (nearestId !== hoveredIdRef.current) {
        // Hover target changed (including becoming null): reset the hold timer.
        hoveredIdRef.current = nearestId;
        holdStartRef.current = nearestId !== null ? now : null;
        confirmedRef.current = false;
        setHoveredId(nearestId);
        setHoldProgress(0);
      } else if (nearestId !== null && holdStartRef.current !== null) {
        const elapsed = now - holdStartRef.current;
        const progress = Math.min(1, elapsed / holdMs);
        setHoldProgress(progress);

        if (progress >= 1 && !confirmedRef.current && nearest !== null) {
          confirmedRef.current = true;
          onConfirmRef.current(nearest);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [active, holdMs, radius]);

  return { hoveredId, holdProgress };
}
