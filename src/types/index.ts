export type Operation = 'add' | 'minus' | 'multiply' | 'divide' | 'mix';

export type Level = 'easy' | 'medium' | 'hard';

export interface Question {
  expression: string;
  correct: number;
  wrongs: [number, number];
}

// x,y = pixel CENTER
export interface Bubble {
  id: string;
  value: number;
  isCorrect: boolean;
  x: number;
  y: number;
}

// pixel position of index finger tip, or null when no hand detected
export type HandPosition = { x: number; y: number } | null;
