// All sound is synthesised with WebAudio oscillators — no audio files,
// nothing to load. A soft paper snap for playing a card, a low thud for
// a strike, a little rising arpeggio when a lantern is snuffed out.
let context = null;

function audio() {
  if (!context) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    context = new Factory();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

function tone(freq, start, length, type, gainValue) {
  const ctx = audio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
  gain.gain.setValueAtTime(gainValue, ctx.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + length + 0.02);
}

export function playCardSound() {
  tone(620, 0, 0.09, "triangle", 0.12);
  tone(930, 0.05, 0.12, "triangle", 0.1);
}

export function strikeSound() {
  tone(140, 0, 0.22, "sine", 0.22);
  tone(90, 0.02, 0.3, "triangle", 0.16);
}

export function hurtSound() {
  tone(220, 0, 0.18, "sawtooth", 0.05);
  tone(174, 0.1, 0.24, "sawtooth", 0.05);
}

export function winFanfare() {
  [523, 659, 784, 1047, 1319].forEach((freq, i) => tone(freq, i * 0.13, 0.4, "triangle", 0.14));
}

export function loseDirge() {
  [392, 330, 262, 196].forEach((freq, i) => tone(freq, i * 0.22, 0.5, "sine", 0.14));
}

export function selectTick() {
  tone(880, 0, 0.05, "square", 0.03);
}
