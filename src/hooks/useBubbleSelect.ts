import { useEffect, useRef, useState } from 'react';
import type { Bubble, HandPoint } from '@/types';

export interface BubbleHoverState {
  /** True while any tracked hand is currently inside this bubble. */
  isHovering: boolean;
  /** 0..1 continuous-hold progress for this bubble. 0 when not hovering. */
  holdProgress: number;
}

export interface UseBubbleSelectOptions {
  /** The bubbles currently on screen for the active question. */
  bubbles: Bubble[];
  /** Latest tracked index-finger-tip pixel positions, 0 to 2 entries (one
   * per detected hand). */
  handPositions: HandPoint[];
  /** Gate the selection loop on/off (e.g. only run during the game screen). */
  active: boolean;
  /** Fired exactly once when a bubble has been continuously hovered for
   * `holdMs` by at least one hand. Read via a ref internally, so it's
   * always safe to pass an inline closure without memoizing it. */
  onConfirm: (bubble: Bubble) => void;
  /** Continuous-hover duration required to confirm a selection. Default 2500ms. */
  holdMs?: number;
  /** Hover collision radius in pixels. Default 60. */
  radius?: number;
}

export interface UseBubbleSelectResult {
  /** Per-bubble-id hover + hold-progress state. Bubbles with no entry are
   * not currently hovered by any hand. */
  hoverStates: Record<string, BubbleHoverState>;
}

const DEFAULT_HOLD_MS = 2500;
const DEFAULT_RADIUS = 60;
const EMPTY_HOVER_STATES: Record<string, BubbleHoverState> = {};

/**
 * Drives the hand-over-bubble hover + 2500ms hold-to-confirm mechanic via a
 * requestAnimationFrame loop (rather than reacting to handPositions state
 * changes directly), so the hold-progress fill animates smoothly regardless
 * of how often MediaPipe emits new results.
 *
 * Hover/hold is tracked per bubble (not per hand): a bubble counts as
 * hovered whenever ANY tracked hand is within `radius` of it, so up to 2
 * hands can independently hover + hold 2 different bubbles at once, and a
 * hand-off between hands over the same bubble doesn't reset its timer.
 *
 * Latest bubbles/handPositions/onConfirm are read from refs inside the rAF
 * loop to avoid stale closures. All hold timers reset whenever the
 * `bubbles` array reference changes (i.e. a new question was loaded) or
 * `active` toggles off/on, and a confirmed-set guard ensures onConfirm
 * fires at most once per bubble per round.
 */
export function useBubbleSelect(options: UseBubbleSelectOptions): UseBubbleSelectResult {
  const {
    bubbles,
    handPositions,
    active,
    onConfirm,
    holdMs = DEFAULT_HOLD_MS,
    radius = DEFAULT_RADIUS,
  } = options;

  const [hoverStates, setHoverStates] = useState<Record<string, BubbleHoverState>>(
    EMPTY_HOVER_STATES,
  );

  const bubblesRef = useRef(bubbles);
  const handPositionsRef = useRef(handPositions);
  const onConfirmRef = useRef(onConfirm);
  const holdStartByBubbleId = useRef(new Map<string, number>());
  const confirmedBubbleIds = useRef(new Set<string>());

  useEffect(() => {
    bubblesRef.current = bubbles;
  }, [bubbles]);

  useEffect(() => {
    handPositionsRef.current = handPositions;
  }, [handPositions]);

  useEffect(() => {
    onConfirmRef.current = onConfirm;
  }, [onConfirm]);

  // New question (bubbles reference changed) or activation toggled: reset
  // all hover/hold tracking so stale state never leaks across rounds.
  useEffect(() => {
    holdStartByBubbleId.current.clear();
    confirmedBubbleIds.current.clear();
    setHoverStates(EMPTY_HOVER_STATES);
  }, [bubbles, active]);

  useEffect(() => {
    if (!active) return undefined;

    let rafId = 0;

    const tick = () => {
      const positions = handPositionsRef.current;
      const currentBubbles = bubblesRef.current;
      const now = performance.now();

      const nextStates: Record<string, BubbleHoverState> = {};
      let toConfirm: Bubble | null = null;

      for (const bubble of currentBubbles) {
        const hovered = positions.some(
          (p) => Math.hypot(bubble.x - p.x, bubble.y - p.y) < radius,
        );

        if (!hovered) {
          holdStartByBubbleId.current.delete(bubble.id);
          confirmedBubbleIds.current.delete(bubble.id);
          nextStates[bubble.id] = { isHovering: false, holdProgress: 0 };
          continue;
        }

        let holdStart = holdStartByBubbleId.current.get(bubble.id);
        if (holdStart === undefined) {
          holdStart = now;
          holdStartByBubbleId.current.set(bubble.id, holdStart);
        }

        const elapsed = now - holdStart;
        const progress = Math.min(1, elapsed / holdMs);
        nextStates[bubble.id] = { isHovering: true, holdProgress: progress };

        if (progress >= 1 && !confirmedBubbleIds.current.has(bubble.id) && !toConfirm) {
          confirmedBubbleIds.current.add(bubble.id);
          toConfirm = bubble;
        }
      }

      setHoverStates(nextStates);
      if (toConfirm) {
        onConfirmRef.current(toConfirm);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [active, holdMs, radius]);

  return { hoverStates };
}
