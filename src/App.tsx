import { useEffect, useRef, useState } from 'react';
import AnswerBubble, { type BubbleColorSlot } from '@/components/AnswerBubble';
import Camera from '@/components/Camera';
import HandTracker from '@/components/HandTracker';
import Menu from '@/components/Menu';
import QuestionDisplay from '@/components/QuestionDisplay';
import { useBubbleSelect } from '@/hooks/useBubbleSelect';
import { useHandDetection } from '@/hooks/useHandDetection';
import { checkAnswer, generateQuestion, makeBubbles } from '@/hooks/useMathEngine';
import type { Bubble, Level, Operation, Question } from '@/types';
import { playFeedbackSound } from '@/utils/sound';

type Screen = 'menu' | 'game' | 'feedback' | 'summary';

interface FeedbackState {
  correct: boolean;
  correctValue: number;
}

const TOTAL_QUESTIONS = 10;
const FEEDBACK_DURATION_MS = 1500;

/** Maps bubble render order -> AnswerBubble accent color slot. */
const COLOR_SLOTS: readonly BubbleColorSlot[] = ['a', 'b', 'c'];

function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [operation, setOperation] = useState<Operation | null>(null);
  const [level, setLevel] = useState<Level | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [questionCount, setQuestionCount] = useState(0);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Hand tracking only actively runs during 'game' — paused during the
  // feedback flash / menu / summary so a lingering hand can't accidentally
  // start confirming the next round's bubbles early.
  const { handPos, landmarks } = useHandDetection({
    video,
    screenW: window.innerWidth,
    screenH: window.innerHeight,
    enabled: screen === 'game',
  });

  const handleConfirm = (bubble: Bubble) => {
    if (!currentQuestion) return;
    const isCorrect = checkAnswer(bubble.value, currentQuestion.correct);
    playFeedbackSound(isCorrect ? 'correct' : 'wrong');

    setScore((prev) => (isCorrect ? prev + 1 : prev));
    setStreak((prev) => {
      const next = isCorrect ? prev + 1 : 0;
      setBestStreak((best) => Math.max(best, next));
      return next;
    });
    setFeedback({ correct: isCorrect, correctValue: currentQuestion.correct });
    setQuestionCount((prev) => prev + 1);
    setScreen('feedback');
  };

  const { hoveredId, holdProgress } = useBubbleSelect({
    bubbles,
    handPos,
    active: screen === 'game',
    onConfirm: handleConfirm,
  });

  // Advance to the next question (or the summary screen) after each
  // feedback flash finishes.
  useEffect(() => {
    if (screen !== 'feedback') return undefined;

    const timer = window.setTimeout(() => {
      if (questionCount >= TOTAL_QUESTIONS) {
        setVideo(null);
        setScreen('summary');
        return;
      }
      if (operation && level) {
        const nextQuestion = generateQuestion(operation, level);
        setCurrentQuestion(nextQuestion);
        setBubbles(makeBubbles(nextQuestion, window.innerWidth, window.innerHeight));
      }
      setFeedback(null);
      setScreen('game');
    }, FEEDBACK_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [screen, questionCount, operation, level]);

  const handleStart = (selectedOperation: Operation, selectedLevel: Level) => {
    const firstQuestion = generateQuestion(selectedOperation, selectedLevel);

    setOperation(selectedOperation);
    setLevel(selectedLevel);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setQuestionCount(0);
    setFeedback(null);
    setCurrentQuestion(firstQuestion);
    setBubbles(makeBubbles(firstQuestion, window.innerWidth, window.innerHeight));
    setScreen('game');
  };

  const handlePlayAgain = () => {
    setVideo(null);
    setOperation(null);
    setLevel(null);
    setCurrentQuestion(null);
    setBubbles([]);
    setFeedback(null);
    setScreen('menu');
  };

  if (screen === 'menu') {
    return <Menu onStart={handleStart} />;
  }

  if (screen === 'summary') {
    return (
      <div className="relative flex h-screen w-screen animate-[screen-fade_250ms_ease-out] flex-col items-center justify-center gap-6 overflow-hidden bg-bg text-center">
        <h1 className="font-kanit text-4xl font-extrabold text-white sm:text-5xl">Game Over!</h1>
        <p className="font-kanit text-2xl font-medium text-white/80">
          Score: <span className="font-bold text-result-correct">{score}</span> / {TOTAL_QUESTIONS}
        </p>
        <p className="font-kanit text-lg font-medium text-white/60">Best streak: {bestStreak}</p>
        <button
          type="button"
          onClick={handlePlayAgain}
          className="mt-4 rounded-full bg-gradient-to-r from-bubble-a to-bubble-b px-12 py-4 font-kanit text-xl font-bold text-white shadow-[0_0_30px_rgba(247,183,49,0.4)] transition-all duration-150 hover:scale-105"
        >
          Back to Menu
        </button>
      </div>
    );
  }

  // screen is 'game' or 'feedback' — camera stays mounted across both so the
  // stream isn't re-acquired between questions.
  const questionNumber = Math.min(questionCount + 1, TOTAL_QUESTIONS);

  return (
    <Camera onVideoReady={setVideo} canvasRef={canvasRef}>
      <HandTracker landmarks={landmarks} canvasRef={canvasRef} show={screen === 'game'} />

      <div className="absolute left-4 top-4 z-20 rounded-full bg-black/50 px-3 py-1 font-kanit font-medium text-white shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
        Score: {score}
      </div>
      <div
        className={[
          'absolute right-4 top-4 z-20 flex items-center gap-1 rounded-full bg-black/50 px-3 py-1',
          'font-kanit font-medium text-white shadow-[0_2px_8px_rgba(0,0,0,0.5)]',
          streak >= 3 ? 'text-bubble-a shadow-[0_0_16px_rgba(247,183,49,0.6)]' : '',
        ].join(' ')}
      >
        {streak >= 3 && (
          <span aria-hidden="true" className="animate-pulse">
            🔥
          </span>
        )}
        <span>Streak: {streak}</span>
      </div>
      <div className="absolute left-1/2 top-4 z-20 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 font-kanit font-medium text-white shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
        {questionNumber} / {TOTAL_QUESTIONS}
      </div>

      {currentQuestion && <QuestionDisplay expression={currentQuestion.expression} />}

      {bubbles.map((bubble, index) => (
        <AnswerBubble
          key={bubble.id}
          bubble={bubble}
          colorSlot={COLOR_SLOTS[index] ?? 'a'}
          isHovering={hoveredId === bubble.id}
          holdProgress={hoveredId === bubble.id ? holdProgress : 0}
        />
      ))}

      {screen === 'feedback' && feedback && (
        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-3">
          <div
            aria-hidden="true"
            className={[
              'absolute inset-0 animate-[feedback-flash_400ms_ease-out]',
              feedback.correct ? 'bg-result-correct/30' : 'bg-result-wrong/30',
            ].join(' ')}
          />
          <div className="relative flex animate-[feedback-pop_300ms_ease-out] flex-col items-center gap-3">
            <p className="font-kanit text-6xl font-extrabold text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)]">
              {feedback.correct ? '✓ Correct!' : '✗ Wrong'}
            </p>
            {!feedback.correct && (
              <p className="font-kanit text-3xl font-bold text-white/90">
                Answer: {feedback.correctValue}
              </p>
            )}
          </div>
        </div>
      )}
    </Camera>
  );
}

export default App;
