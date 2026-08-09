import { getStoryTitle, getTotalQuestions } from '@/hooks/useQuizEngine';

export interface MenuProps {
  onStart: () => void;
}

/**
 * Start menu — shows the reading passage title and kicks off the quiz.
 * Purely local UI; hand tracking only kicks in on the game screen.
 */
function Menu({ onStart }: MenuProps) {
  return (
    <div className="relative flex h-screen w-screen animate-[screen-fade_250ms_ease-out] items-center justify-center overflow-hidden bg-bg">
      {/* Background blobs */}
      <div
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 animate-float rounded-full opacity-20 blur-3xl"
        style={{ backgroundColor: '#2563eb' }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 -right-32 h-[28rem] w-[28rem] animate-float rounded-full opacity-20 blur-3xl [animation-delay:-2s]"
        style={{ backgroundColor: '#38bdf8' }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 animate-float rounded-full opacity-15 blur-3xl [animation-delay:-4s]"
        style={{ backgroundColor: '#818cf8' }}
        aria-hidden="true"
      />

      {/* Content */}
      <div className="relative z-10 flex w-full max-w-xl flex-col items-center gap-8 px-6 text-center">
        <div className="flex flex-col items-center gap-2">
          <h1 className="font-kanit text-4xl font-extrabold text-white sm:text-5xl">
            No Touch English
          </h1>
          <p className="font-kanit text-sm font-medium text-white/50">
            Wave your hand. Pick the answer. No touch needed.
          </p>
        </div>

        <section className="flex w-full flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-6 py-6">
          <h2 className="font-kanit text-xs font-medium uppercase tracking-widest text-white/40">
            — Reading —
          </h2>
          <p className="font-kanit text-2xl font-bold text-white">📖 {getStoryTitle()}</p>
          <p className="font-kanit text-sm text-white/50">
            {getTotalQuestions()} comprehension questions
          </p>
        </section>

        <button
          type="button"
          onClick={onStart}
          className="mt-2 rounded-full bg-gradient-to-r from-bubble-a to-bubble-b px-12 py-4 font-kanit text-xl font-bold text-white shadow-[0_0_30px_rgba(37,99,235,0.5)] transition-all duration-150 hover:scale-105"
        >
          START
        </button>
      </div>
    </div>
  );
}

export default Menu;
