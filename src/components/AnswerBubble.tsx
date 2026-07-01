import type { CSSProperties } from 'react';
import type { Bubble } from '@/types';

export type BubbleColorSlot = 'a' | 'b' | 'c';

export interface AnswerBubbleProps {
  /** Bubble data — value, isCorrect, id, and x/y pixel CENTER position. */
  bubble: Bubble;
  /** Which bubble color slot (a/b/c) drives this bubble's accent color. */
  colorSlot: BubbleColorSlot;
  /** True while the tracked finger cursor is currently inside the bubble. */
  isHovering: boolean;
  /** 0..1 hold-progress, drives the ring fill. Owned/updated by the caller. */
  holdProgress: number;
}

const SLOT_COLORS: Record<BubbleColorSlot, string> = {
  a: '#f7b731',
  b: '#4bcffa',
  c: '#a29bfe',
};

const BUBBLE_SIZE = 120;
const RING_RADIUS = 56;
const RING_STROKE_WIDTH = 5;
// 2π · 56 ≈ 351.9, per design.md.
const RING_CIRCUMFERENCE = 352;

/**
 * Circular answer bubble with a hold-progress ring, positioned via inline
 * left/top so its (x, y) pixel CENTER can be driven dynamically per round.
 * Purely presentational — collision detection + hold timing live in Phase 7.
 */
function AnswerBubble({ bubble, colorSlot, isHovering, holdProgress }: AnswerBubbleProps) {
  const accentColor = SLOT_COLORS[colorSlot];
  const clampedProgress = Math.min(1, Math.max(0, holdProgress));
  const dashOffset = RING_CIRCUMFERENCE * (1 - clampedProgress);

  const wrapperStyle: CSSProperties = {
    left: bubble.x - BUBBLE_SIZE / 2,
    top: bubble.y - BUBBLE_SIZE / 2,
    ...(isHovering
      ? {
          borderColor: accentColor,
          backgroundColor: `${accentColor}40`,
          boxShadow: `0 0 24px ${accentColor}`,
        }
      : {}),
  };

  return (
    <div
      className={[
        'absolute flex h-[120px] w-[120px] items-center justify-center rounded-full',
        'border-2 border-white/40 bg-black/40 backdrop-blur-sm',
        'transition-all duration-200',
        isHovering ? 'scale-110' : '',
      ].join(' ')}
      style={wrapperStyle}
    >
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
        viewBox={`0 0 ${BUBBLE_SIZE} ${BUBBLE_SIZE}`}
        aria-hidden="true"
      >
        <circle
          cx={BUBBLE_SIZE / 2}
          cy={BUBBLE_SIZE / 2}
          r={RING_RADIUS}
          fill="none"
          stroke="rgba(255,255,255,0.15)"
          strokeWidth={RING_STROKE_WIDTH}
        />
        <circle
          cx={BUBBLE_SIZE / 2}
          cy={BUBBLE_SIZE / 2}
          r={RING_RADIUS}
          fill="none"
          stroke={accentColor}
          strokeWidth={RING_STROKE_WIDTH}
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 80ms linear' }}
        />
      </svg>
      <span className="relative z-10 font-kanit text-3xl font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] md:text-4xl">
        {bubble.value}
      </span>
    </div>
  );
}

export default AnswerBubble;
