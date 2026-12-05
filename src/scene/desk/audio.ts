/**
 * The one AudioContext, shared by every sound in the scene.
 *
 * Browsers cap how many contexts a page may open (Chrome allows six) and each one
 * carries its own hardware callback, so the typing and the music must not each
 * create their own. Created lazily on the first user gesture, because a context
 * constructed before one starts suspended and stays that way.
 */

export type Audio = {
  ctx: AudioContext;
  /** Everything routes through here, so one gain governs the whole scene. */
  master: GainNode;
  /** One second of white noise, reused wherever noise is needed. */
  noise: AudioBuffer;
  /** Synthetic room impulse for the music's reverb send. */
  impulse: AudioBuffer;
};

let audio: Audio | null = null;

const MASTER_GAIN = 0.5;

/** Exponentially decaying noise — a serviceable small-room impulse response. */
function buildImpulse(ctx: AudioContext, seconds: number, decay: number) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i += 1) {
      // Independent noise per channel decorrelates the two, which is what makes
      // the tail sound wide rather than like a mono echo.
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }

  return buffer;
}

export function getAudio(): Audio | null {
  if (audio) return audio;

  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;

  const ctx = new Ctor();

  const master = ctx.createGain();
  master.gain.value = MASTER_GAIN;
  master.connect(ctx.destination);

  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;

  audio = { ctx, master, noise, impulse: buildImpulse(ctx, 1.9, 2.4) };
  return audio;
}

/**
 * Browsers start the context paused until a tap or key. iOS can also pause it
 * later ("interrupted": screen lock, a call, another app), so wake it from any
 * state that isn't running.
 */
export function resume() {
  if (audio && audio.ctx.state !== "running") audio.ctx.resume().catch(() => {});
}

/** Not in every DOM type list yet: only Safari has it (iOS 17+). */
type WithAudioSession = Navigator & { audioSession?: { type: string } };

/**
 * On iPhone, sound made like ours follows the Silent switch. "playback" plays
 * it anyway, like a video; "auto" goes back to normal. Other browsers don't
 * have this, so nothing changes there.
 */
export function playInSilentMode(on: boolean): void {
  const session = (navigator as WithAudioSession).audioSession;
  if (session) session.type = on ? "playback" : "auto";
}
