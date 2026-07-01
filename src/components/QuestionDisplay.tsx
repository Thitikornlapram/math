export interface QuestionDisplayProps {
  /** Full question expression, e.g. "5 + 3 =". */
  expression: string;
}

/**
 * Centered math-question card, rendered above the camera feed.
 * Purely presentational — driven entirely by the `expression` prop.
 */
function QuestionDisplay({ expression }: QuestionDisplayProps) {
  return (
    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
      <div className="animate-[question-enter_300ms_ease-out] rounded-2xl bg-black/60 px-8 py-4 backdrop-blur-sm">
        <p className="whitespace-nowrap font-kanit text-5xl font-extrabold text-white drop-shadow-[0_4px_16px_rgba(0,0,0,1)] md:text-6xl lg:text-7xl">
          {expression}
        </p>
      </div>
    </div>
  );
}

export default QuestionDisplay;
