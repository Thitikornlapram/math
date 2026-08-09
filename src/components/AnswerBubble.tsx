import type { CSSProperties } from 'react';
import type { Bubble } from '@/types';

export type BubbleColorSlot = 'a' | 'b' | 'c' | 'd';

export interface AnswerBubbleProps {
  /** Bubble data — answer text, isCorrect, id, and x/y pixel CENTER position. */
  bubble: Bubble;
  /** Which bubble color slot (a/b/c/d) drives this bubble's accent color. */
  colorSlot: BubbleColorSlot;
  /** True while the tracked finger cursor is currently inside the bubble. */
  isHovering: boolean;
  /** 0..1 hold-progress, drives the fill bar. Owned/updated by the caller. */
  holdProgress: number;
}

const SLOT_COLORS: Record<BubbleColorSlot, string> = {
  a: '#5ec8f8',
  b: '#7c9fff',
  c: '#4fd1c5',
  d: '#a78bfa',
};

const CARD_WIDTH = 220;
const CARD_MIN_HEIGHT = 92;

/**
 * Rounded answer card holding a text choice, positioned via inline
 * left/top so its (x, y) pixel CENTER can be driven dynamically per round.
 * A bottom fill bar tracks hold-progress instead of a circular ring, since
 * the card holds wrapped multi-word text rather than a single digit.
 */
function AnswerBubble({ bubble, colorSlot, isHovering, holdProgress }: AnswerBubbleProps) {
  const accentColor = SLOT_COLORS[colorSlot];
  const clampedProgress = Math.min(1, Math.max(0, holdProgress));

  const wrapperStyle: CSSProperties = {
    left: bubble.x - CARD_WIDTH / 2,
    top: bubble.y - CARD_MIN_HEIGHT / 2,
    width: CARD_WIDTH,
    minHeight: CARD_MIN_HEIGHT,
    ...(isHovering
      ? {
          borderColor: accentColor,
          backgroundColor: `${accentColor}33`,
          boxShadow: `0 0 24px ${accentColor}`,
        }
      : {}),
  };

  return (
    <div
      className={[
        'absolute flex flex-col items-center justify-center gap-2 rounded-3xl px-4 py-3',
        'border-2 border-white/30 bg-surface/70 backdrop-blur-sm',
        'transition-all duration-200',
        isHovering ? 'scale-105' : '',
      ].join(' ')}
      style={wrapperStyle}
    >
      <span className="text-center font-kanit text-base font-semibold leading-snug text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-lg">
        {bubble.label}
      </span>
      <div aria-hidden="true" className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
        <div
          className="h-full rounded-full"
          style={{
            width: `${clampedProgress * 100}%`,
            backgroundColor: accentColor,
            transition: 'width 80ms linear',
          }}
        />
      </div>
    </div>
  );
}

export default AnswerBubble;
