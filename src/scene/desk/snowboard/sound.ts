import { getAudio, resume } from "@/scene/desk/audio";
import voiceUrl from "./awawa.m4a?url&no-inline";

/**
 * Sound effects for the snowboarding game: chiptune notes made live, plus
 * Axel's recorded "awawa" for the hyraxes (the made-up voice is the backup).
 */

function start() {
  const audio = getAudio();
  if (!audio) return null;
  resume();
  return audio;
}

/** One note that slides from `from` to `to` Hz. */
function tone(type: OscillatorType, from: number, to: number, duration: number, volume = 0.035, delay = 0) {
  const audio = start();
  if (!audio) return;
  const { ctx, master } = audio;
  const t = ctx.currentTime + 0.01 + delay;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

function notes(list: number[], step: number, length: number, volume = 0.035) {
  list.forEach((freq, i) => tone("square", freq, freq, length, volume, i * step));
}

export const jumpSound = () => tone("square", 320, 760, 0.12, 0.03);
export const springSound = () => tone("square", 180, 1200, 0.3, 0.03);
export const flakeSound = () => notes([1320, 1980], 0.05, 0.07, 0.03);
export const dieSound = () => tone("square", 700, 80, 0.7, 0.04);
export const clearSound = () => notes([523, 659, 784, 1047, 1319], 0.1, 0.16);
export const onsenSound = () => notes([392, 523, 659, 784, 659, 784, 1047], 0.14, 0.2);

/* ------------------------------------------------------------ the voice */

/** How loud the recording plays, next to the beeps. Turn up or down here. */
const VOICE_VOLUME = 0.18;

/** The recording, with where the voice starts and ends (silence cut off). */
let voice: { buffer: AudioBuffer; start: number; end: number; gain: number } | null = null;
let voiceRequested = false;

/** Loads the recording once. Called when the game starts (after a key or tap). */
export function loadVoice(): void {
  if (voiceRequested) return;
  const audio = start();
  if (!audio) return;
  voiceRequested = true;
  fetch(voiceUrl)
    .then((response) => response.arrayBuffer())
    .then((data) => audio.ctx.decodeAudioData(data))
    .then((buffer) => {
      voice = trimSilence(buffer);
    })
    .catch(() => {
      // Keep the made-up voice.
    });
}

/** Finds where the sound is, and how much to turn it up to a steady level. */
function trimSilence(buffer: AudioBuffer) {
  const data = buffer.getChannelData(0);
  let peak = 0;
  for (const v of data) peak = Math.max(peak, Math.abs(v));
  const quiet = peak * 0.08;
  let first = 0;
  while (first < data.length && Math.abs(data[first]) < quiet) first++;
  let last = data.length - 1;
  while (last > first && Math.abs(data[last]) < quiet) last--;
  const pad = 0.02 * buffer.sampleRate;
  return {
    buffer,
    start: Math.max(0, first - pad) / buffer.sampleRate,
    end: Math.min(data.length, last + pad) / buffer.sampleRate,
    gain: peak > 0 ? VOICE_VOLUME / peak : 1,
  };
}

/** Plays the recording faster (higher) by `rate`. False if it isn't loaded. */
function playVoice(rate: number, length = Infinity, volume = 1): boolean {
  const audio = start();
  if (!audio || !voice) return false;
  const { ctx, master } = audio;
  const source = ctx.createBufferSource();
  source.buffer = voice.buffer;
  source.playbackRate.value = rate;
  const gain = ctx.createGain();
  gain.gain.value = voice.gain * volume;
  source.connect(gain).connect(master);
  source.start(ctx.currentTime + 0.01, voice.start, Math.min(voice.end - voice.start, length));
  return true;
}

export function stompSound(): void {
  tone("square", 300, 70, 0.14, 0.05);
  // Just the start of the voice, high and quick: "awa!"
  if (!playVoice(1.45, 0.22, 0.8)) awaSound([1300, 1500, 1100], 0.07);
}

/** A hyrax voice: "a-wa-wa". A little higher or lower each time. */
export function awawaSound(): void {
  if (playVoice(1.05 + Math.random() * 0.25)) return;
  awaSound([1000, 1180, 1050], 0);
  awaSound([780, 1220, 1080], 0.12);
  awaSound([760, 1180, 980], 0.24);
}

/**
 * The made-up voice: a buzzy note through a filter that opens up, which
 * sounds a bit like a mouth saying "wa".
 */
function awaSound([low, high, end]: number[], delay: number) {
  const audio = start();
  if (!audio) return;
  const { ctx, master } = audio;
  const t = ctx.currentTime + 0.01 + delay;
  const osc = ctx.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(low, t);
  osc.frequency.linearRampToValueAtTime(high, t + 0.035);
  osc.frequency.linearRampToValueAtTime(end, t + 0.09);
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = 6;
  filter.frequency.setValueAtTime(700, t);
  filter.frequency.linearRampToValueAtTime(2400, t + 0.04);
  filter.frequency.linearRampToValueAtTime(1400, t + 0.1);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.045, t + 0.015);
  gain.gain.setValueAtTime(0.045, t + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
  osc.connect(filter).connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + 0.13);
}
