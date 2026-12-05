/**
 * Synthesised mechanical-keyboard sound.
 *
 * No audio files. A keyswitch is two things acoustically — a very short, bright
 * transient as the stem clicks, and a short band-limited resonance as the case
 * and plate ring — and both are cheap to build from filtered white noise. That
 * avoids shipping samples, avoids a network fetch, and means every keystroke can
 * be varied slightly rather than being the same sample retriggered, which is what
 * makes sampled typing loops sound fake.
 *
 * Everything is scheduled on the AudioContext clock rather than with timers:
 * setTimeout jitters by whole frames under load, and typing is exactly the kind
 * of fast rhythm where that's audible.
 *
 * The context itself lives in audio.ts and is shared with the music — browsers cap
 * how many a page may open, and two would also mean two hardware callbacks.
 */

import { getAudio, resume } from "./audio";

/**
 * How long the current burst runs, in `performance.now() / 1000`. Read by the
 * figure's hands so they type harder while it's audible — the sound and the
 * animation would look disconnected otherwise.
 */
export const typing = { until: 0 };

/**
 * How hard one hand types right now, 0..1. Full during a burst; otherwise slow
 * waves with pauses, the two hands offset so they never move in unison.
 */
export function typingEnvelope(t: number, side: 1 | -1, still: boolean): number {
  if (still) return 0;
  if (performance.now() / 1000 < typing.until) return 1;
  return 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.31 + (side > 0 ? 1.2 : 0)));
}

/** Keystroke level, relative to the shared master. */
const LEVEL = 0.85;

type KeyOptions = {
  /** 0–1. Space bar and modifiers hit harder than letters. */
  force: number;
  /** Body resonance centre, Hz. Lower reads as a deeper case. */
  thock: number;
};

function keystroke(at: number, { force, thock }: KeyOptions) {
  const a = getAudio();
  if (!a) return;
  const { ctx, master, noise } = a;

  /* ---- click: the stem. Very short, very bright, near-instant attack. ---- */
  const click = ctx.createBufferSource();
  click.buffer = noise;

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 2400 + Math.random() * 700;

  // A peak up in the 5kHz region is what reads as "click" rather than "hiss".
  const peak = ctx.createBiquadFilter();
  peak.type = "peaking";
  peak.frequency.value = 4800 + Math.random() * 1400;
  peak.Q.value = 1.3;
  peak.gain.value = 9;

  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(0.0001, at);
  clickGain.gain.linearRampToValueAtTime(force * 0.85 * LEVEL, at + 0.0009);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.013);

  click.connect(hp).connect(peak).connect(clickGain).connect(master);
  // Random offset into the shared buffer: variation without extra buffers.
  click.start(at, Math.random() * 0.5);
  click.stop(at + 0.05);

  /* ---- body: case and plate ringing. Longer, narrow, much lower. ---- */
  const body = ctx.createBufferSource();
  body.buffer = noise;

  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = thock;
  bp.Q.value = 4.5;

  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(0.0001, at);
  bodyGain.gain.linearRampToValueAtTime(force * 0.75 * LEVEL, at + 0.002);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.07 + force * 0.03);

  body.connect(bp).connect(bodyGain).connect(master);
  body.start(at, Math.random() * 0.5);
  body.stop(at + 0.14);
}

/** One soft key press, for typing in the terminal. Also moves the hands. */
export function playKeystroke() {
  typing.until = performance.now() / 1000 + 0.35;
  const a = getAudio();
  if (!a) return;
  resume();
  keystroke(a.ctx.currentTime + 0.005, {
    force: 0.45 + Math.random() * 0.25,
    thock: 175 + Math.random() * 70,
  });
}

/**
 * Plays a short burst of typing.
 *
 * The gaps between keys are the part that matters. Even intervals read as a
 * machine, so this draws a fast base interval and then occasionally inserts a
 * longer pause — someone thinking mid-sentence — and occasionally a very short
 * one, for the rolls you get on common letter pairs.
 */
export function playTypingBurst() {
  const a = getAudio();
  if (!a) return;

  // The click that got us here is the gesture the context needs.
  resume();

  let at = a.ctx.currentTime + 0.02;
  const keys = 15 + Math.floor(Math.random() * 9);

  for (let i = 0; i < keys; i += 1) {
    const heavy = Math.random() < 0.14;
    keystroke(at, {
      force: heavy ? 0.95 + Math.random() * 0.05 : 0.55 + Math.random() * 0.3,
      thock: heavy ? 120 + Math.random() * 30 : 175 + Math.random() * 70,
    });

    let gap = 0.052 + Math.random() * 0.07;
    if (Math.random() < 0.1) gap += 0.17 + Math.random() * 0.22; // pause to think
    else if (Math.random() < 0.22) gap *= 0.55; // roll
    at += gap;
  }

  typing.until = performance.now() / 1000 + (at - a.ctx.currentTime) + 0.25;
}
