import type { Bubble, Level, Operation, Question } from '@/types';

/**
 * Pure math-engine logic for Math Touch Camera.
 *
 * NOTE: despite the filename (kept for later-phase import convenience),
 * these are plain, side-effect-free functions — no React involved —
 * so they can be unit tested and called directly from the console.
 */

const BUBBLE_RADIUS = 60;
const MIN_EDGE_DISTANCE = 80;
const MIN_BUBBLE_DISTANCE = 160;
const CENTER_ZONE = { width: 300, height: 120 };
const PLACEMENT_RETRY_CAP = 200;

type ConcreteOperation = Exclude<Operation, 'mix'>;

const NON_DIVIDE_OPS: readonly Exclude<ConcreteOperation, 'divide'>[] = [
  'add',
  'minus',
  'multiply',
];

const HARD_OPS: readonly ConcreteOperation[] = ['add', 'minus', 'multiply', 'divide'];

/** Inclusive random integer in [min, max]. */
function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom<T>(items: readonly T[]): T {
  // items is always non-empty in this module's usage
  return items[randomInt(0, items.length - 1)] as T;
}

function getOperandRange(level: Level): { min: number; max: number } {
  switch (level) {
    case 'easy':
      return { min: 1, max: 10 };
    case 'medium':
      return { min: 1, max: 50 };
    case 'hard':
      return { min: 1, max: 100 };
  }
}

/**
 * Resolves a user-selected Operation (which may be 'mix') plus a Level
 * into a single concrete operation to actually generate.
 * 'divide' is only ever produced when level === 'hard'.
 */
function resolveOperation(op: Operation, level: Level): ConcreteOperation {
  if (op === 'mix') {
    return level === 'hard' ? pickRandom(HARD_OPS) : pickRandom(NON_DIVIDE_OPS);
  }
  if (op === 'divide' && level !== 'hard') {
    return pickRandom(NON_DIVIDE_OPS);
  }
  return op;
}

/**
 * Generates two wrong-answer distractors for a given correct value:
 * each = correct +/- random(1,15), never negative, never equal to the
 * correct answer, and never equal to each other.
 */
function generateWrongs(correct: number): [number, number] {
  const makeWrong = (exclude: readonly number[]): number => {
    for (let attempt = 0; attempt < 500; attempt++) {
      const delta = randomInt(1, 15);
      const sign = Math.random() < 0.5 ? -1 : 1;
      const candidate = correct + sign * delta;
      if (candidate < 0) continue;
      if (candidate === correct) continue;
      if (exclude.includes(candidate)) continue;
      return candidate;
    }
    // Extremely unlikely fallback: walk upward until a valid value is found.
    let fallback = correct + 1;
    while (fallback === correct || exclude.includes(fallback)) {
      fallback += 1;
    }
    return fallback;
  };

  const w1 = makeWrong([]);
  const w2 = makeWrong([w1]);
  return [w1, w2];
}

/**
 * Generates a math Question for the given operation + level.
 */
export function generateQuestion(op: Operation, level: Level): Question {
  const resolvedOp = resolveOperation(op, level);
  const { min, max } = getOperandRange(level);

  switch (resolvedOp) {
    case 'add': {
      const a = randomInt(min, max);
      const b = randomInt(min, max);
      const correct = a + b;
      return { expression: `${a} + ${b} =`, correct, wrongs: generateWrongs(correct) };
    }
    case 'minus': {
      const x = randomInt(min, max);
      const y = randomInt(min, max);
      // Ensure a >= b so the result is never negative.
      const a = Math.max(x, y);
      const b = Math.min(x, y);
      const correct = a - b;
      return { expression: `${a} - ${b} =`, correct, wrongs: generateWrongs(correct) };
    }
    case 'multiply': {
      const a = randomInt(min, max);
      const b = randomInt(min, max);
      const correct = a * b;
      return { expression: `${a} × ${b} =`, correct, wrongs: generateWrongs(correct) };
    }
    case 'divide': {
      // Divide only occurs on 'hard'. Keep divisor/result modest so the
      // dividend stays a sane, readable number while guaranteeing a
      // whole-number answer: dividend = divisor * result.
      const divisor = randomInt(2, 12);
      const result = randomInt(1, 12);
      const dividend = divisor * result;
      return {
        expression: `${dividend} ÷ ${divisor} =`,
        correct: result,
        wrongs: generateWrongs(result),
      };
    }
  }
}

/** Fisher-Yates shuffle (non-mutating). */
function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(0, i);
    const tmp = result[i] as T;
    result[i] = result[j] as T;
    result[j] = tmp;
  }
  return result;
}

/**
 * Places 3 bubbles (1 correct + 2 wrong, order shuffled) on-screen with:
 *  - centers kept >= 80px from every edge
 *  - centers >= 160px apart from each other
 *  - centers outside the ~300x120 center "question card" zone
 * Uses rejection sampling with a retry cap, then relaxes constraints
 * gracefully (spacing first, then center-zone) so 3 bubbles are always
 * returned on-screen.
 */
export function makeBubbles(question: Question, screenW: number, screenH: number): Bubble[] {
  const entries: { value: number; isCorrect: boolean }[] = shuffle([
    { value: question.correct, isCorrect: true },
    { value: question.wrongs[0], isCorrect: false },
    { value: question.wrongs[1], isCorrect: false },
  ]);

  const centerX = screenW / 2;
  const centerY = screenH / 2;
  const zoneLeft = centerX - CENTER_ZONE.width / 2 - BUBBLE_RADIUS;
  const zoneRight = centerX + CENTER_ZONE.width / 2 + BUBBLE_RADIUS;
  const zoneTop = centerY - CENTER_ZONE.height / 2 - BUBBLE_RADIUS;
  const zoneBottom = centerY + CENTER_ZONE.height / 2 + BUBBLE_RADIUS;

  const isInCenterZone = (x: number, y: number): boolean =>
    x >= zoneLeft && x <= zoneRight && y >= zoneTop && y <= zoneBottom;

  const minX = MIN_EDGE_DISTANCE;
  const maxX = Math.max(MIN_EDGE_DISTANCE, screenW - MIN_EDGE_DISTANCE);
  const minY = MIN_EDGE_DISTANCE;
  const maxY = Math.max(MIN_EDGE_DISTANCE, screenH - MIN_EDGE_DISTANCE);

  const placed: { x: number; y: number }[] = [];

  const isFarEnoughFromOthers = (x: number, y: number): boolean =>
    placed.every((p) => Math.hypot(p.x - x, p.y - y) >= MIN_BUBBLE_DISTANCE);

  const attemptPlacement = (
    attempts: number,
    enforceCenterZone: boolean,
    enforceSpacing: boolean,
  ): { x: number; y: number } | null => {
    for (let i = 0; i < attempts; i++) {
      const x = randomInt(minX, maxX);
      const y = randomInt(minY, maxY);
      if (enforceCenterZone && isInCenterZone(x, y)) continue;
      if (enforceSpacing && !isFarEnoughFromOthers(x, y)) continue;
      return { x, y };
    }
    return null;
  };

  for (let i = 0; i < 3; i++) {
    // Try strict rules first, then relax spacing, then relax center-zone
    // avoidance, guaranteeing a placement is always produced.
    const strict = attemptPlacement(PLACEMENT_RETRY_CAP, true, true);
    const relaxedSpacing = strict ?? attemptPlacement(PLACEMENT_RETRY_CAP, true, false);
    const relaxedAll = relaxedSpacing ?? attemptPlacement(PLACEMENT_RETRY_CAP, false, false);
    const finalPos = relaxedAll ?? { x: randomInt(minX, maxX), y: randomInt(minY, maxY) };
    placed.push(finalPos);
  }

  return entries.map((entry, i) => ({
    id: `bubble-${i}`,
    value: entry.value,
    isCorrect: entry.isCorrect,
    x: (placed[i] as { x: number; y: number }).x,
    y: (placed[i] as { x: number; y: number }).y,
  }));
}

/** Returns true when the selected answer matches the correct answer. */
export function checkAnswer(selected: number, correct: number): boolean {
  return selected === correct;
}
