/**
 * Synthesised electric guitar through a small amp. No audio files, like the
 * rest of the scene.
 *
 * Each string is a Karplus-Strong pluck: a short burst of noise fed through a
 * delay loop one period long, which slowly loses its high end. That is close to
 * how a real string rings out. Notes are built on first use and kept.
 *
 * The amp is a soft clipper for a little crunch, then a speaker-like filter.
 * Each click plays the next power chord of G, D, E, C.
 */

import { getAudio, resume, type Audio } from "./audio";

/** Open strings, low to high: E2 A2 D3 G3 B3 E4. */
const OPEN = [82.41, 110, 146.83, 196, 246.94, 329.63];

/** Frets per string, low to high. null = string not played. */
const CHORDS: (number | null)[][] = [
  [3, 5, 5, null, null, null], // G5
  [null, 5, 7, 7, null, null], // D5
  [0, 2, 2, null, null, null], // E5
  [null, 3, 5, 5, null, null], // C5
];

const SECONDS = 3;
/** Level into the amp. Higher means more crunch. */
const DRIVE = 1.4;
/** Level out of the amp, relative to the shared master. */
const LEVEL = 0.35;
/** Time between strings in one down strum. */
const SPREAD = 0.018;
const REVERB = 0.14;

const notes = new Map<number, AudioBuffer>();
let nextChord = 0;
let lastStrum: GainNode | null = null;
let amp: AudioNode | null = null;

function pluck(ctx: AudioContext, freq: number): AudioBuffer {
  const cached = notes.get(freq);
  if (cached) return cached;

  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.floor(rate * SECONDS), rate);
  const out = buffer.getChannelData(0);
  const period = Math.round(rate / freq);
  // Steel strings on a solid body ring a long time. Low ones ring longer.
  const ringSeconds = 6 - freq * 0.008;
  const loss = Math.pow(0.001, 1 / (freq * ringSeconds));

  // Only lightly softened noise: a bright pick attack.
  let soft = 0;
  for (let i = 0; i < period; i++) {
    soft = soft * 0.3 + (Math.random() * 2 - 1) * 0.7;
    out[i] = soft;
  }
  // Each sample: the average of two samples one period back, a bit quieter.
  out[period] = loss * out[0];
  for (let i = period + 1; i < out.length; i++) {
    out[i] = loss * 0.5 * (out[i - period] + out[i - period - 1]);
  }
  // Fade the tail, so the buffer end isn't heard as a cut.
  const fade = Math.floor(rate * 0.4);
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;

  notes.set(freq, buffer);
  return buffer;
}

/** Soft clip curve: quiet parts pass, loud parts round off. */
function crunchCurve(amount: number): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    curve[i] = Math.tanh(amount * x) / Math.tanh(amount);
  }
  return curve;
}

/** The amp: crunch, then a speaker-like tone and a little room. Made once. */
function ampChain({ ctx, master, impulse }: Audio): AudioNode {
  if (amp) return amp;

  const drive = ctx.createGain();
  drive.gain.value = DRIVE;
  const shaper = ctx.createWaveShaper();
  shaper.curve = crunchCurve(2.5);
  shaper.oversample = "4x";

  // A small speaker: no deep bass, a push in the mids, soft on top.
  const lowCut = ctx.createBiquadFilter();
  lowCut.type = "highpass";
  lowCut.frequency.value = 90;
  const mids = ctx.createBiquadFilter();
  mids.type = "peaking";
  mids.frequency.value = 900;
  mids.gain.value = 3;
  const highCut = ctx.createBiquadFilter();
  highCut.type = "lowpass";
  highCut.frequency.value = 3600;
  const out = ctx.createGain();
  out.gain.value = LEVEL;

  drive.connect(shaper).connect(lowCut).connect(mids).connect(highCut).connect(out).connect(master);

  const reverb = ctx.createConvolver();
  reverb.buffer = impulse;
  const wet = ctx.createGain();
  wet.gain.value = REVERB;
  out.connect(reverb).connect(wet).connect(master);

  amp = drive;
  return amp;
}

/** Plays one down strum of the next chord. */
export function strum(): void {
  const a = getAudio();
  if (!a) return;
  // The click that got us here is the gesture the context needs.
  resume();

  const { ctx } = a;
  const at = ctx.currentTime + 0.01;

  // A new strum mutes the last one, like a hand landing on the strings.
  lastStrum?.gain.setTargetAtTime(0, at, 0.03);
  const strumGain = ctx.createGain();
  strumGain.connect(ampChain(a));
  lastStrum = strumGain;

  const frets = CHORDS[nextChord];
  nextChord = (nextChord + 1) % CHORDS.length;

  let order = 0;
  let last: AudioBufferSourceNode | null = null;
  for (let string = 0; string < frets.length; string++) {
    const fret = frets[string];
    if (fret === null) continue;
    const source = ctx.createBufferSource();
    source.buffer = pluck(ctx, OPEN[string] * 2 ** (fret / 12));
    const level = ctx.createGain();
    level.gain.value = 0.75 + Math.random() * 0.25;
    source.connect(level).connect(strumGain);
    source.start(at + order * SPREAD + Math.random() * 0.004);
    order += 1;
    last = source;
  }

  // Free the strum's nodes once its last string has rung out.
  if (last) last.onended = () => strumGain.disconnect();
}
