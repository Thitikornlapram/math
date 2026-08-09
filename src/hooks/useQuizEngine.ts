import type { Bubble, QuizQuestion } from '@/types';

/**
 * Pure quiz-engine logic for No Touch English — "The Flying Dutchman"
 * reading-comprehension quiz. Side-effect-free so it can be tested directly.
 */

const STORY_TITLE = 'The Flying Dutchman';

const QUESTIONS: readonly QuizQuestion[] = [
  {
    id: 1,
    prompt: 'What time was it in the morning?',
    choices: ['2 o’clock', '4 o’clock', '6 o’clock', '8 o’clock'],
    correctIndex: 1,
  },
  {
    id: 2,
    prompt: 'Where were they sailing?',
    choices: ['Around Cape Hope', 'Around England', 'Around America', 'Around Australia'],
    correctIndex: 0,
  },
  {
    id: 3,
    prompt: 'What did the lookout boy see?',
    choices: ['A small boat', 'A whale', 'A huge ship', 'An airplane'],
    correctIndex: 2,
  },
  {
    id: 4,
    prompt: 'Where was the ship coming from?',
    choices: ['The right side', 'The left side', 'Behind them', 'Above them'],
    correctIndex: 1,
  },
  {
    id: 5,
    prompt: 'How did the people feel when they saw the ship?',
    choices: ['Happy', 'Angry', 'Surprised', 'Sleepy'],
    correctIndex: 2,
  },
  {
    id: 6,
    prompt: 'What happened to the strange ship?',
    choices: ['It stopped.', 'It sank.', 'It disappeared.', 'It turned around.'],
    correctIndex: 2,
  },
  {
    id: 7,
    prompt: 'What was the name of the ghost ship?',
    choices: ['The Black Pearl', 'The Flying Dutchman', 'The Sea Ghost', 'The Great Ship'],
    correctIndex: 1,
  },
  {
    id: 8,
    prompt: 'Who was the captain of the ship?',
    choices: ['Captain Jack', 'Captain Smith', 'Captain Van der Decken', 'Captain William'],
    correctIndex: 2,
  },
  {
    id: 9,
    prompt: 'What happened to the captain and his crew?',
    choices: ['They went home.', 'They died.', 'They escaped.', 'They became sailors again.'],
    correctIndex: 1,
  },
  {
    id: 10,
    prompt: 'According to the legend, what happens to whoever looks at the ship?',
    choices: ['They become rich.', 'They become a captain.', 'They disappear.', 'They find treasure.'],
    correctIndex: 2,
  },
];

export function getStoryTitle(): string {
  return STORY_TITLE;
}

export function getTotalQuestions(): number {
  return QUESTIONS.length;
}

/** Returns the question at `index` (0-based), in fixed story order. */
export function getQuestion(index: number): QuizQuestion {
  const question = QUESTIONS[index % QUESTIONS.length];
  if (!question) throw new Error(`No question at index ${index}`);
  return question;
}

/** Inclusive random integer in [min, max]. */
function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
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

const BUBBLE_HALF_WIDTH = 120;
const BUBBLE_HALF_HEIGHT = 55;
const MIN_EDGE_DISTANCE = 120;
const MIN_BUBBLE_DISTANCE = 260;
const CENTER_ZONE = { width: 480, height: 220 };
const PLACEMENT_RETRY_CAP = 200;

/**
 * Places the 4 answer-choice bubbles (shuffled) on-screen with:
 *  - centers kept >= 120px from every edge
 *  - centers >= 260px apart from each other
 *  - centers outside the question-card center zone
 * Uses rejection sampling with a retry cap, then relaxes constraints
 * gracefully (spacing first, then center-zone) so all 4 bubbles are always
 * returned on-screen.
 */
export function makeBubbles(question: QuizQuestion, screenW: number, screenH: number): Bubble[] {
  const entries = shuffle(
    question.choices.map((label, i) => ({ label, isCorrect: i === question.correctIndex })),
  );

  const centerX = screenW / 2;
  const centerY = screenH / 2;
  const zoneLeft = centerX - CENTER_ZONE.width / 2 - BUBBLE_HALF_WIDTH;
  const zoneRight = centerX + CENTER_ZONE.width / 2 + BUBBLE_HALF_WIDTH;
  const zoneTop = centerY - CENTER_ZONE.height / 2 - BUBBLE_HALF_HEIGHT;
  const zoneBottom = centerY + CENTER_ZONE.height / 2 + BUBBLE_HALF_HEIGHT;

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

  for (let i = 0; i < entries.length; i++) {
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
    label: entry.label,
    isCorrect: entry.isCorrect,
    x: (placed[i] as { x: number; y: number }).x,
    y: (placed[i] as { x: number; y: number }).y,
  }));
}

/** Returns true when the selected bubble is the correct answer. */
export function checkAnswer(bubble: Bubble): boolean {
  return bubble.isCorrect;
}
