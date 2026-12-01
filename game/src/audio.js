// Harvest Hollow — sounds: tiny WebAudio synth blips, no audio files.
// Everything is generated at run time, so the game loads nothing over the network.
let ctx = null;

function audioCtx() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
  const ac = audioCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t = ac.currentTime + when;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  till() { tone(140, 0.12, 'triangle', 0.15); tone(90, 0.1, 'triangle', 0.12, 0.06); },
  plant() { tone(520, 0.1, 'sine', 0.12); tone(660, 0.12, 'sine', 0.1, 0.07); },
  water() { tone(880, 0.08, 'sine', 0.07); tone(740, 0.08, 'sine', 0.07, 0.08); tone(620, 0.1, 'sine', 0.07, 0.16); },
  harvest() { tone(523, 0.1, 'triangle', 0.14); tone(659, 0.1, 'triangle', 0.14, 0.08); tone(784, 0.16, 'triangle', 0.14, 0.16); },
  coin() { tone(988, 0.09, 'square', 0.06); tone(1319, 0.18, 'square', 0.06, 0.08); },
  error() { tone(180, 0.15, 'sawtooth', 0.06); },
  click() { tone(440, 0.05, 'sine', 0.08); },
  festival() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, i * 0.12));
  },
};

/** Unlock audio on the first user gesture (browsers require one). */
export function unlockAudio() {
  audioCtx();
}
