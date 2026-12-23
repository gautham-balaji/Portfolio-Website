import { PHRASES, type Phrase } from '@/lib/voice';
import { picks } from './picks';

export const BARS = 64;
const byId = (id: string) => document.getElementById(id)!;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** A loudness outline for a sentence: one bump per syllable, a dip per space. */
function outline(said: string) {
  const out = new Float32Array(BARS);
  const letters = [...said.toLowerCase()];
  for (let i = 0; i < BARS; i++) {
    const at = ((i - 7) / (BARS - 14)) * letters.length;
    let level = 0;
    letters.forEach((c, k) => {
      const loud = /[aeiouy]/.test(c) ? 1 : /[a-z]/.test(c) ? 0.5 : 0;
      level += loud * Math.exp(-((at - k - 0.5) ** 2) / 0.9);
    });
    out[i] = Math.min(1, level * (0.62 + 0.38 * Math.sin(i * 12.9898) ** 2));
  }
  return out;
}

export function voiceScene() {
  const frame = byId('window');
  const typed = byId('typed');
  const sent = byId('sent');
  const answer = byId('voice-answer');
  const wave = new Float32Array(BARS);
  let phrase: Phrase | null = null;
  let target = new Float32Array(BARS);
  let since = 0;
  let long = 1;

  const choices = picks('voice', (id) => {
    phrase = PHRASES.find((p) => p.id === id) ?? null;
    if (!phrase) return;
    target = outline(phrase.said);
    long = 0.5 + phrase.said.length * 0.062;
    since = 0;
    frame.classList.remove('tabbed');
    typed.textContent = '';
    sent.hidden = true;
    answer.innerHTML = '<p>Listening…</p>';
    if (calm.matches || !document.documentElement.classList.contains('live')) finish();
  });

  function finish() {
    if (!phrase) return;
    typed.textContent = phrase.then === 'send' ? '' : phrase.types;
    sent.textContent = phrase.types;
    sent.hidden = phrase.then !== 'send';
    frame.classList.toggle('tabbed', phrase.then === 'tab');
    answer.innerHTML = `<p>${phrase.because}</p>`;
    frame.setAttribute(
      'aria-label',
      phrase.then === 'send'
        ? `Chat window. “${phrase.types}” was sent.`
        : phrase.then === 'tab'
          ? 'A new tab opened.'
          : `Chat window. “${phrase.types}” is typed and waiting.`,
    );
    phrase = null;
  }

  return {
    /** Bar heights for this frame, 0 to 1. */
    step(dt: number, clock: number) {
      since += dt;
      const front = (since / long) * BARS;
      for (let i = 0; i < BARS; i++) {
        const hum =
          0.035 +
          0.02 * Math.sin(clock * 1.7 + i * 0.55) +
          0.015 * Math.sin(clock * 2.9 - i * 0.9);
        const heard = front - i;
        const level = heard > 0 ? target[i]! * (0.82 + 0.5 * Math.exp(-heard / 5)) : 0;
        const goal = Math.max(hum, level);
        wave[i]! += (goal - wave[i]!) * (1 - Math.exp(-dt * (goal > wave[i]! ? 26 : 7)));
      }
      if (phrase) {
        const share = Math.min(1, since / long);
        typed.textContent = phrase.types.slice(
          0,
          Math.round(share * (phrase.said.length + 2)),
        );
        if (since > long + (phrase.then === 'nothing' ? 0.1 : 0.45)) finish();
      }
      return wave;
    },
    arrive() {
      choices.demo('send', 900);
    },
    leave: choices.rest,
  };
}
