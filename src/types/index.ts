export interface QuizQuestion {
  id: number;
  prompt: string;
  choices: string[];
  correctIndex: number;
}

// x,y = pixel CENTER
export interface Bubble {
  id: string;
  label: string;
  isCorrect: boolean;
  x: number;
  y: number;
}

// pixel position of one detected hand's index finger tip
export type HandPoint = { x: number; y: number };
