/**
 * Tiny fail-safe beep synth built on the Web Audio API — no audio assets,
 * no npm dependency. Every call is wrapped in try/catch so an unsupported
 * or autoplay-blocked AudioContext can never interrupt gameplay; sound is
 * a pure enhancement, not a requirement.
 */

export type FeedbackSoundKind = 'correct' | 'wrong';

let sharedContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (sharedContext) return sharedContext;

  const Ctor = window.AudioContext;
  if (!Ctor) return null;

  sharedContext = new Ctor();
  return sharedContext;
}

/**
 * Plays a short synthesized tone for a correct/wrong answer confirmation.
 * Safe to call unconditionally from game logic — never throws.
 */
export function playFeedbackSound(kind: FeedbackSoundKind): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }

    const now = ctx.currentTime;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = 'sine';
    gain.gain.setValueAtTime(0.0001, now);

    if (kind === 'correct') {
      oscillator.frequency.setValueAtTime(880, now);
      oscillator.frequency.setValueAtTime(1175, now + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.2, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    } else {
      oscillator.frequency.setValueAtTime(280, now);
      oscillator.frequency.setValueAtTime(180, now + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.2, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    }

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.4);
  } catch {
    // Sound is a non-critical enhancement — never let it affect gameplay.
  }
}
