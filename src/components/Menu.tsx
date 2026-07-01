import type { CSSProperties } from 'react';
import { useState } from 'react';
import type { Level, Operation } from '@/types';

export interface MenuProps {
  onStart: (operation: Operation, level: Level) => void;
}

interface OperationConfig {
  operation: Operation;
  label: string;
  emoji: string;
  /** Single accent color, or a [from, to] gradient pair for Mix. */
  color: string | [string, string];
}

const OPERATIONS: readonly OperationConfig[] = [
  { operation: 'add', label: 'Add', emoji: '➕', color: '#f7b731' },
  { operation: 'minus', label: 'Minus', emoji: '➖', color: '#ff5e57' },
  { operation: 'multiply', label: 'Multiply', emoji: '✖️', color: '#a29bfe' },
  { operation: 'divide', label: 'Divide', emoji: '➗', color: '#4bcffa' },
  { operation: 'mix', label: 'Mix', emoji: '🔀', color: ['#f7b731', '#4bcffa'] },
];

interface LevelConfig {
  level: Level;
  label: string;
  color: string;
}

const LEVELS: readonly LevelConfig[] = [
  { level: 'easy', label: 'Easy', color: '#0be881' },
  { level: 'medium', label: 'Medium', color: '#f7b731' },
  { level: 'hard', label: 'Hard', color: '#ff5e57' },
];

/**
 * Builds the default / selected inline styles for a pill button driven by a
 * single accent color. Structure (padding, radius, font) stays in Tailwind;
 * only the color values — which are fully dynamic per operation/level — are
 * set inline, since Tailwind can't interpolate arbitrary runtime colors.
 */
function pillStyle(color: string, selected: boolean): CSSProperties {
  return selected
    ? {
        backgroundColor: `${color}66`, // ~40% alpha
        borderColor: color,
        borderWidth: 2,
        boxShadow: `0 0 20px ${color}`,
      }
    : {
        backgroundColor: `${color}33`, // ~20% alpha
        borderColor: `${color}66`, // ~40% alpha
        borderWidth: 1,
      };
}

/**
 * Start menu — pick a math operation and a difficulty level, then start the
 * game. Purely local UI state; hand tracking only kicks in on the game
 * screen (Phase 7).
 */
function Menu({ onStart }: MenuProps) {
  const [operation, setOperation] = useState<Operation | null>(null);
  const [level, setLevel] = useState<Level | null>(null);

  const canStart = operation !== null && level !== null;

  const handleStart = () => {
    if (operation === null || level === null) return;
    onStart(operation, level);
  };

  return (
    <div className="relative flex h-screen w-screen animate-[screen-fade_250ms_ease-out] items-center justify-center overflow-hidden bg-bg">
      {/* Background blobs */}
      <div
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 animate-float rounded-full opacity-20 blur-3xl"
        style={{ backgroundColor: '#f7b731' }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 -right-32 h-[28rem] w-[28rem] animate-float rounded-full opacity-20 blur-3xl [animation-delay:-2s]"
        style={{ backgroundColor: '#4bcffa' }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 animate-float rounded-full opacity-15 blur-3xl [animation-delay:-4s]"
        style={{ backgroundColor: '#a29bfe' }}
        aria-hidden="true"
      />

      {/* Content */}
      <div className="relative z-10 flex w-full max-w-xl flex-col items-center gap-8 px-6 text-center">
        <div className="flex flex-col items-center gap-2">
          <h1 className="font-kanit text-4xl font-extrabold text-white sm:text-5xl">
            Math Touch
          </h1>
          <p className="font-kanit text-sm font-medium text-white/50">
            Wave your hand. Pick the answer. No touch needed.
          </p>
        </div>

        <section className="flex w-full flex-col items-center gap-4">
          <h2 className="font-kanit text-xs font-medium uppercase tracking-widest text-white/40">
            — Choose Operation —
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {OPERATIONS.map(({ operation: op, label, emoji, color }) => {
              const selected = operation === op;
              const isGradient = Array.isArray(color);

              const style: CSSProperties = isGradient
                ? selected
                  ? { borderColor: '#ffffff', borderWidth: 2, boxShadow: `0 0 20px ${color[1]}` }
                  : { borderColor: 'rgba(255,255,255,0.2)', borderWidth: 1 }
                : pillStyle(color, selected);

              return (
                <button
                  key={op}
                  type="button"
                  onClick={() => setOperation(op)}
                  aria-pressed={selected}
                  className={[
                    'flex items-center gap-2 rounded-full border px-6 py-3',
                    'font-kanit text-sm font-semibold text-white',
                    'transition-all duration-150',
                    isGradient ? 'bg-gradient-to-r from-bubble-a to-bubble-b' : '',
                    selected ? 'scale-105' : 'hover:scale-105',
                  ].join(' ')}
                  style={style}
                >
                  <span aria-hidden="true">{emoji}</span>
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="flex w-full flex-col items-center gap-4">
          <h2 className="font-kanit text-xs font-medium uppercase tracking-widest text-white/40">
            — Choose Level —
          </h2>
          <div className="flex items-center justify-center gap-3">
            {LEVELS.map(({ level: lvl, label, color }) => {
              const selected = level === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  aria-pressed={selected}
                  className={[
                    'flex items-center gap-2 rounded-full border px-6 py-3',
                    'font-kanit text-sm font-medium text-white',
                    'transition-all duration-150',
                    selected ? 'scale-105' : 'hover:scale-105',
                  ].join(' ')}
                  style={pillStyle(color, selected)}
                >
                  <span aria-hidden="true" className="text-xs" style={{ color }}>
                    &#9679;
                  </span>
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </section>

        <button
          type="button"
          onClick={handleStart}
          disabled={!canStart}
          className={[
            'mt-2 rounded-full bg-gradient-to-r from-bubble-a to-bubble-b px-12 py-4',
            'font-kanit text-xl font-bold text-white',
            'shadow-[0_0_30px_rgba(247,183,49,0.4)]',
            'transition-all duration-150',
            canStart ? 'hover:scale-105' : 'cursor-not-allowed opacity-40',
          ].join(' ')}
        >
          START
        </button>
      </div>
    </div>
  );
}

export default Menu;
