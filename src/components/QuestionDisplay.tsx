export interface QuestionDisplayProps {
  /** Full comprehension-question text, e.g. "Where were they sailing?". */
  prompt: string;
}

/**
 * Centered question card, rendered above the camera feed. Text wraps
 * (rather than a single-line math expression) since English questions run
 * much longer than a math expression. Purely presentational.
 */
function QuestionDisplay({ prompt }: QuestionDisplayProps) {
  return (
    <div className="absolute left-1/2 top-1/2 w-full max-w-xl -translate-x-1/2 -translate-y-1/2 px-4">
      <div className="animate-[question-enter_300ms_ease-out] rounded-2xl bg-surface/70 px-8 py-5 text-center backdrop-blur-sm">
        <p className="font-kanit text-2xl font-bold leading-snug text-white drop-shadow-[0_4px_16px_rgba(0,0,0,1)] sm:text-3xl">
          {prompt}
        </p>
      </div>
    </div>
  );
}

export default QuestionDisplay;
