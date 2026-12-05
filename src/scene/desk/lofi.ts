import { getAudio, resume, type Audio } from "./audio";

/**
 * A small lofi hip-hop engine, synthesised.
 *
 * No audio file. Partly because shipping an unlicensed track on a public
 * portfolio is a real liability, and partly because the genre is unusually
 * tractable to generate: a slow swung beat, a four-bar seventh-chord loop, a
 * muffled top end and vinyl noise. Chord progressions aren't copyrightable, so
 * what comes out is genuinely original.
 *
 * Signal flow. Everything the music makes goes through its own bus, NOT straight
 * to the shared master, because the lowpass that gives lofi its muffled warmth
 * must not also muffle the keyboard clicks:
 *
 *   voices ─┬─────────────────────────► busGain → lowpass → shared master
 *           └─ send → convolver → wet ─┘
 */

const BPM = 76;
const BEAT = 60 / BPM;
/** Eighth notes. */
const STEP = BEAT / 2;
/** Four bars of eighths. */
const STEPS = 32;

/**
 * Swing. Odd eighths land late by this fraction of a step — the single change
 * that stops the beat sounding like a drum machine.
 */
const SWING = 0.18;

/* ------------------------------------------------------------------ material */

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

/**
 * I–vi–ii–V in C, voiced with sevenths. One chord per bar. Generic enough to be
 * nobody's melody, which is the point.
 */
const CHORDS = [
  { notes: [60, 64, 67, 71], bass: 36 }, // Cmaj7
  { notes: [57, 60, 64, 67], bass: 33 }, // Am7
  { notes: [62, 65, 69, 72], bass: 38 }, // Dm7
  { notes: [55, 59, 62, 65], bass: 31 }, // G7
];

/** Per-bar drum patterns, eight eighths each. */
const KICK = [1, 0, 0, 0, 0, 0, 1, 0];
const SNARE = [0, 0, 1, 0, 0, 0, 1, 0];
const HAT = [0, 1, 0, 1, 0, 1, 0, 1];

/**
 * Sparse melody over the loop, as [step, midi]. Deliberately thin — a lofi lead
 * leaves most of the bar empty, and anything busier competes with the page.
 */
const MELODY: [number, number][] = [
  [2, 79],
  [5, 76],
  [10, 72],
  [13, 74],
  [18, 79],
  [21, 81],
  [26, 76],
  [29, 72],
];

/* -------------------------------------------------------------------- voices */

type Bus = {
  dry: GainNode;
  send: GainNode;
};

/** Rhodes-ish key. A sine fundamental plus a faster-decaying bell partial. */
function key(a: Audio, bus: Bus, at: number, note: number, gain: number) {
  const { ctx } = a;
  const freq = midi(note);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.linearRampToValueAtTime(gain, at + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, at + 1.9);

  const body = ctx.createOscillator();
  body.type = "sine";
  body.frequency.value = freq;

  // Slightly detuned second voice — the beating between them is most of what
  // reads as an electric piano rather than a test tone.
  const detune = ctx.createOscillator();
  detune.type = "triangle";
  detune.frequency.value = freq * 1.0015;
  const detuneGain = ctx.createGain();
  detuneGain.gain.value = 0.4;

  // Bell partial: two octaves up, decays much faster, gives the attack its tine.
  const bell = ctx.createOscillator();
  bell.type = "sine";
  bell.frequency.value = freq * 4.01;
  const bellEnv = ctx.createGain();
  bellEnv.gain.setValueAtTime(0.0001, at);
  bellEnv.gain.linearRampToValueAtTime(gain * 0.16, at + 0.006);
  bellEnv.gain.exponentialRampToValueAtTime(0.0001, at + 0.35);

  body.connect(env);
  detune.connect(detuneGain).connect(env);
  bell.connect(bellEnv).connect(env);

  env.connect(bus.dry);
  env.connect(bus.send);

  for (const osc of [body, detune, bell]) {
    osc.start(at);
    osc.stop(at + 2.1);
  }
}

function bass(a: Audio, bus: Bus, at: number, note: number, gain: number) {
  const { ctx } = a;

  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.value = midi(note);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.linearRampToValueAtTime(gain, at + 0.02);
  env.gain.exponentialRampToValueAtTime(0.0001, at + 0.9);

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 420;

  osc.connect(env).connect(lp).connect(bus.dry);
  osc.start(at);
  osc.stop(at + 1.0);
}

/** Kick: a sine sweeping down in pitch. The sweep IS the thump. */
function kick(a: Audio, bus: Bus, at: number) {
  const { ctx } = a;

  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(125, at);
  osc.frequency.exponentialRampToValueAtTime(45, at + 0.11);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.linearRampToValueAtTime(0.9, at + 0.006);
  env.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);

  osc.connect(env).connect(bus.dry);
  osc.start(at);
  osc.stop(at + 0.35);
}

function snare(a: Audio, bus: Bus, at: number, gain: number) {
  const { ctx, noise } = a;

  const src = ctx.createBufferSource();
  src.buffer = noise;

  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 1750;
  bp.Q.value = 0.9;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.linearRampToValueAtTime(gain, at + 0.003);
  env.gain.exponentialRampToValueAtTime(0.0001, at + 0.17);

  src.connect(bp).connect(env);
  env.connect(bus.dry);
  env.connect(bus.send);

  src.start(at, Math.random() * 0.5);
  src.stop(at + 0.25);
}

function hat(a: Audio, bus: Bus, at: number, gain: number) {
  const { ctx, noise } = a;

  const src = ctx.createBufferSource();
  src.buffer = noise;

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 7800;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.linearRampToValueAtTime(gain, at + 0.002);
  env.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);

  src.connect(hp).connect(env).connect(bus.dry);
  src.start(at, Math.random() * 0.5);
  src.stop(at + 0.08);
}

/* ------------------------------------------------------------------ transport */

let bus: Bus | null = null;
let busGain: GainNode | null = null;
/** Taps the music so the speakers can bounce to it. */
let analyser: AnalyserNode | null = null;
let bins: Uint8Array<ArrayBuffer> | null = null;
let crackle: AudioBufferSourceNode | null = null;
let timer: number | null = null;

let step = 0;
let nextStepTime = 0;
let playing = false;

/** Look-ahead window. Schedule anything due within this. */
const LOOKAHEAD = 0.15;
const TICK_MS = 25;

function buildBus(a: Audio) {
  const { ctx } = a;

  busGain = ctx.createGain();
  busGain.gain.value = 0;

  // The defining lofi move: roll the top end off hard. On the music bus only —
  // routing the keyboard through this would muffle the clicks too.
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 5200;
  lp.Q.value = 0.6;

  analyser = ctx.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.5;
  bins = new Uint8Array(analyser.frequencyBinCount);

  busGain.connect(lp).connect(analyser).connect(a.master);

  const dry = ctx.createGain();
  dry.gain.value = 0.9;
  dry.connect(busGain);

  const convolver = ctx.createConvolver();
  convolver.buffer = a.impulse;
  const wet = ctx.createGain();
  wet.gain.value = 0.32;
  const send = ctx.createGain();
  send.gain.value = 1;
  send.connect(convolver).connect(wet).connect(busGain);

  bus = { dry, send };
}

function startCrackle(a: Audio) {
  const { ctx, noise } = a;

  const src = ctx.createBufferSource();
  src.buffer = noise;
  src.loop = true;

  // Band-limited hiss, kept very low. Presence matters more than level: it fills
  // the silence between notes, which is what makes the loop feel continuous
  // rather than like separate samples firing.
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 3200;

  const g = ctx.createGain();
  g.gain.value = 0.035;

  src.connect(hp).connect(g).connect(busGain!);
  src.start();

  crackle = src;
}

function scheduleStep(a: Audio, index: number, at: number) {
  if (!bus) return;

  const bar = Math.floor(index / 8);
  const inBar = index % 8;
  const chord = CHORDS[bar];

  // Chord stab on the downbeat, plus a quieter push on the "and of 2".
  if (inBar === 0) {
    chord.notes.forEach((note, i) => {
      // Spread the voices a few milliseconds apart so it sounds struck rather
      // than triggered — a perfectly simultaneous chord sounds synthetic.
      key(a, bus!, at + i * 0.011, note, 0.115);
    });
  }
  if (inBar === 3) {
    chord.notes.forEach((note, i) => key(a, bus!, at + i * 0.008, note, 0.045));
  }

  if (inBar === 0) bass(a, bus, at, chord.bass, 0.5);
  if (inBar === 5) bass(a, bus, at, chord.bass + 12, 0.28);

  if (KICK[inBar]) kick(a, bus, at);
  if (SNARE[inBar]) snare(a, bus, at, 0.2 + Math.random() * 0.05);
  if (HAT[inBar]) hat(a, bus, at, 0.055 + Math.random() * 0.03);

  for (const [melodyStep, note] of MELODY) {
    if (melodyStep === index) key(a, bus, at, note, 0.055);
  }

  // Occasional vinyl pop, placed off the grid so it reads as surface noise
  // rather than percussion.
  if (Math.random() < 0.28) {
    const pop = a.ctx.createBufferSource();
    pop.buffer = a.noise;
    const g = a.ctx.createGain();
    const popAt = at + Math.random() * STEP;
    g.gain.setValueAtTime(0.0001, popAt);
    g.gain.linearRampToValueAtTime(0.05 + Math.random() * 0.05, popAt + 0.001);
    g.gain.exponentialRampToValueAtTime(0.0001, popAt + 0.02);
    pop.connect(g).connect(busGain!);
    pop.start(popAt, Math.random() * 0.5);
    pop.stop(popAt + 0.05);
  }
}

function tick() {
  const a = getAudio();
  if (!a || !playing) return;

  while (nextStepTime < a.ctx.currentTime + LOOKAHEAD) {
    // Odd eighths land late — the swing.
    const offset = step % 2 === 1 ? STEP * SWING : 0;
    scheduleStep(a, step, nextStepTime + offset);

    nextStepTime += STEP;
    step = (step + 1) % STEPS;
  }
}

/**
 * Listeners for the transport state.
 *
 * The mouse LED can read `isLofiPlaying()` every frame because it lives in a
 * render loop; DOM does not, so anything on the page that shows play/pause needs
 * telling. Without this the command palette's label goes stale the moment the
 * music starts — the entry would still read "Play lofi" while it played.
 */
const listeners = new Set<() => void>();

export function subscribeLofi(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Toggles the music. Returns the new playing state so the caller can reflect it
 * in the UI without a second source of truth.
 */
export function toggleLofi(): boolean {
  const a = getAudio();
  if (!a) return false;

  resume();
  if (!bus) buildBus(a);

  const now = a.ctx.currentTime;

  if (playing) {
    playing = false;
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
    // Ramp rather than cut: stopping a bus at non-zero gain clicks.
    busGain!.gain.cancelScheduledValues(now);
    busGain!.gain.setValueAtTime(busGain!.gain.value, now);
    busGain!.gain.linearRampToValueAtTime(0.0001, now + 0.3);
    crackle?.stop(now + 0.35);
    crackle = null;
    for (const listener of listeners) listener();
    return false;
  }

  playing = true;
  step = 0;
  nextStepTime = now + 0.08;

  busGain!.gain.cancelScheduledValues(now);
  busGain!.gain.setValueAtTime(0.0001, now);
  busGain!.gain.linearRampToValueAtTime(1, now + 0.5);

  startCrackle(a);
  tick();
  timer = window.setInterval(tick, TICK_MS);

  for (const listener of listeners) listener();
  return true;
}

export function isLofiPlaying() {
  return playing;
}

/** Low-end loudness of the music, 0..1. 0 when nothing plays. */
export function getLofiLevel(): number {
  if (!playing || !analyser || !bins) return 0;
  analyser.getByteFrequencyData(bins);
  // The first few bins hold the kick and the bass.
  return (bins[0] + bins[1] + bins[2]) / (3 * 255);
}

