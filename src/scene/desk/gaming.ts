import { clearFocus, focusPoi, getFocus, isGamingShot, subscribeFocus } from "@/scene/cameraFocus";
import { isReducedMotion } from "@/scene/quality";
import { GAMES, hitTest, sameHit, type Cartridge, type Game, type Hit } from "./arcade";
import { getAudio, playInSilentMode, resume } from "./audio";
import { leaveLandscape, turnLandscape } from "./landscape";
import { areLightsOn, toggleLights } from "./lights";
import { flickerNeon } from "./neon";

/**
 * Gaming mode: the camera moves to the monitor, the lights go down, the PC fans
 * and the neon sign go RGB, and the screen plays an intro. When it is ready,
 * Enter (or a tap on the screen) launches it: the camera moves in close, the
 * galaxy flight speeds up, then the arcade menu shows (see arcade.ts). Each
 * game is its own bundle, loaded when you press PLAY.
 *
 * Plain state outside React, like the other desk stores. No three.js here; the
 * terminal loads this file when you type `game`. Leaving the camera shot (Esc,
 * the chip's button, another point of interest) leaves gaming mode too.
 */

/** Intro timing, in seconds. The screen drawing uses the same numbers. */
export const POWER_ON = 0.35;
export const LOADING = 3;
export const INTRO_TIME = POWER_ON + LOADING;

const state = { on: false, at: -Infinity, launchAt: -Infinity, version: 0 };
const listeners = new Set<() => void>();

/** Were the lights on before we turned them off? Put back on exit. */
let lightsWereOn = false;

const now = () => performance.now() / 1000;

function changed() {
  state.version += 1;
  for (const listener of listeners) listener();
}

export function isGaming(): boolean {
  return state.on;
}

/** Seconds since gaming mode started. */
export function gamingTime(): number {
  return now() - state.at;
}

/** Seconds since launch, or -1 before it. */
export function gamingLaunchTime(): number {
  return state.launchAt === -Infinity ? -1 : now() - state.launchAt;
}

/** The intro has finished and it is waiting for Enter. */
export function isGamingReady(): boolean {
  return state.on && state.launchAt === -Infinity && (isReducedMotion() || gamingTime() >= INTRO_TIME);
}

export function getGamingVersion(): number {
  return state.version;
}

export function subscribeGaming(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * 0..1: how far the developer has rolled aside to give you the seat. Seat
 * eases it every frame; Developer reads it to stop typing.
 */
export const aside = { level: 0 };

/** The shared RGB hue, 0..1, so the screen, neon, PC and gamepad cycle together. */
export function gamingHue(offset = 0): number {
  return (now() * 0.12 + offset) % 1;
}

/* ------------------------------------------------------------------ arcade */

/** Seconds after launch before the game menu shows. */
export const MENU_DELAY = 1.1;

/**
 * The game menu. `button`: 0 = PLAY, 1 = EXIT (keyboard focus). `playing` is
 * the game being played (or its loading or "coming soon" screen), or -1 for
 * the menu. `loading` is "busy" while a game's bundle downloads, then "done"
 * while the loading bar fills up. `switchAt` is when the screen last changed,
 * for the old-TV switch effect.
 */
const arcade = {
  game: 0,
  button: 0 as 0 | 1,
  hover: null as Hit,
  playing: -1,
  loading: "idle" as "idle" | "busy" | "done" | "failed",
  loadAt: 0,
  doneAt: 0,
  playAt: 0,
  switchAt: 0,
};

/** The game running now, once its bundle has loaded. */
let cartridge: Cartridge | null = null;
/** Goes up to cancel a game that is still loading. */
let loadId = 0;

export function getArcade(): Readonly<typeof arcade> {
  return arcade;
}

export function getCartridge(): Cartridge | null {
  return cartridge;
}

/** The arcade (menu or a game) is on the screen. */
export function isArcadeOn(): boolean {
  return isMenuOpen();
}

function isMenuOpen(): boolean {
  return (
    state.on &&
    state.launchAt !== -Infinity &&
    (isReducedMotion() || gamingLaunchTime() >= MENU_DELAY)
  );
}

function selectGame(index: number): void {
  arcade.game = (index + GAMES.length) % GAMES.length;
  arcade.button = 0;
  blip(660);
  changed();
}

function playGame(): void {
  arcade.playing = arcade.game;
  arcade.playAt = arcade.switchAt = now();
  arcade.hover = null;
  blip(880, 0.08);
  blip(1320, 0.1, 0.08);
  changed();
  const { load } = GAMES[arcade.game];
  if (load) void loadGame(load);
}

/** Seconds the loading bar takes to fill up once the game has loaded. */
export const FILL_TIME = 0.35;
/** A load quicker than this starts the game at once: the bar was barely seen. */
const QUICK_LOAD = 0.3;

const wait = (seconds: number) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

/** Downloads a game, then starts it, unless we left while it loaded. */
async function loadGame(load: NonNullable<Game["load"]>): Promise<void> {
  const id = ++loadId;
  arcade.loading = "busy";
  arcade.loadAt = now();
  changed();
  try {
    const loaded = await load();
    if (id !== loadId) return;
    if (now() - arcade.loadAt > QUICK_LOAD) {
      // Let the bar reach 100% (and stay a moment) before the game starts.
      arcade.loading = "done";
      arcade.doneAt = now();
      changed();
      await wait(FILL_TIME + 0.2);
      if (id !== loadId) return;
      arcade.switchAt = now();
    }
    cartridge = loaded;
    arcade.loading = "idle";
    cartridge.start();
  } catch {
    if (id !== loadId) return;
    arcade.loading = "failed";
  }
  changed();
}

/** Stops the running game, or cancels one that is still loading. */
function stopGame(): void {
  loadId += 1;
  cartridge?.stop();
  cartridge = null;
  arcade.loading = "idle";
}

function releaseGameKeys(): void {
  cartridge?.releaseKeys();
}

function backToMenu(): void {
  stopGame();
  arcade.playing = -1;
  arcade.switchAt = now();
  blip(440);
  changed();
}

/** A touch button (left, right, jump) pressed or let go, sent to the game as a key. */
export function pressGameKey(key: string, down: boolean): void {
  if (cartridge?.key(key, down) === "quit") backToMenu();
}

/** A press or release on the screen while a game runs (texture coordinates). */
export function pointerGamingScreen(u: number, v: number, down: boolean): void {
  if (!state.on || !cartridge) return;
  if (cartridge.pointer(u, 1 - v, down) === "quit") backToMenu();
}

/** A click or tap on the screen, at `u, v` (texture coordinates, 0..1 from the bottom-left). */
export function pressGamingScreen(u?: number, v?: number): void {
  if (isGamingReady()) {
    launchGaming();
    return;
  }
  // A game takes presses itself (pointerGamingScreen).
  if (!isMenuOpen() || cartridge || u === undefined || v === undefined) return;
  const hit = hitTest(u, 1 - v, arcade.playing >= 0);
  if (!hit) return;
  if (hit.kind === "game") {
    // Tap a game to choose it; tap it again to play.
    if (arcade.game === hit.index) playGame();
    else selectGame(hit.index);
  } else if (hit.kind === "play") playGame();
  else if (hit.kind === "exit") exitGaming();
  else backToMenu();
}

/** The pointer moving over the screen, for hover highlights. */
export function hoverGamingScreen(u: number, v: number): void {
  const hit = isMenuOpen() && !cartridge ? hitTest(u, 1 - v, arcade.playing >= 0) : null;
  if (sameHit(hit, arcade.hover)) return;
  arcade.hover = hit;
  changed();
}

function onKeyDown(event: KeyboardEvent) {
  if (document.documentElement.dataset.paletteOpen) return;

  // A game gets the keys. Esc goes back to the menu, not out of gaming mode.
  if (cartridge) {
    if (event.repeat && event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
      if (event.key === " " || event.key.startsWith("Arrow")) event.preventDefault();
      return;
    }
    const result = cartridge.key(event.key, true);
    if (result === "ignored") return;
    event.preventDefault();
    if (event.key === "Escape") event.stopImmediatePropagation();
    if (result === "quit") backToMenu();
    return;
  }

  if (event.key === "Enter") {
    if (event.repeat) return;
    if (isGamingReady()) {
      launchGaming();
      return;
    }
    if (!isMenuOpen()) return;
    event.preventDefault();
    if (arcade.playing >= 0) backToMenu();
    else if (arcade.button === 0) playGame();
    else exitGaming();
    return;
  }

  if (!isMenuOpen()) return;

  // On "coming soon" (or loading), Esc goes back to the menu instead of
  // leaving gaming mode. This listener was added before the focus chip's, so it runs first.
  if (arcade.playing >= 0) {
    if (event.key === "Escape" || event.key === "Backspace") {
      event.preventDefault();
      event.stopImmediatePropagation();
      backToMenu();
    }
    return;
  }

  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault();
    selectGame(arcade.game + (event.key === "ArrowUp" ? -1 : 1));
  } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    arcade.button = arcade.button === 0 ? 1 : 0;
    blip(550);
    changed();
  }
}

function onKeyUp(event: KeyboardEvent) {
  if (cartridge && cartridge.key(event.key, false) !== "ignored") event.preventDefault();
}

/** Let go of jump even when the finger leaves the screen first. */
function onPointerUp() {
  cartridge?.key(" ", false);
}

export function enterGaming(): void {
  if (state.on) return;
  state.on = true;
  state.at = now();
  state.launchAt = -Infinity;
  Object.assign(arcade, { game: 0, button: 0, hover: null, playing: -1, loading: "idle" });
  lightsWereOn = areLightsOn();
  if (lightsWereOn) toggleLights();
  flickerNeon();
  // Before the first sound: a game should be heard even on a silent iPhone.
  playInSilentMode(true);
  playPowerUp();
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("blur", releaseGameKeys);
  // iOS only wakes sound when a tap ends (finger up). The touch buttons act
  // on finger down, so wake it here too.
  window.addEventListener("touchend", resume, { passive: true });
  void turnLandscape();
  focusPoi("gaming");
  changed();
}

/** Start the game: close-up camera and full speed. Only once the intro is done. */
export function launchGaming(): void {
  if (!isGamingReady()) return;
  state.launchAt = now();
  arcade.switchAt = state.launchAt + (isReducedMotion() ? 0 : MENU_DELAY);
  playLaunch();
  focusPoi("gamingFull");
  changed();
}

export function exitGaming(): void {
  if (!state.on) return;
  state.on = false;
  stopGame();
  window.removeEventListener("keydown", onKeyDown);
  window.removeEventListener("keyup", onKeyUp);
  window.removeEventListener("pointerup", onPointerUp);
  window.removeEventListener("blur", releaseGameKeys);
  window.removeEventListener("touchend", resume);
  playInSilentMode(false);
  leaveLandscape();
  if (lightsWereOn && !areLightsOn()) toggleLights();
  changed();
  if (isGamingShot(getFocus())) clearFocus();
}

// Any other camera shot ends gaming mode.
subscribeFocus(() => {
  if (state.on && !isGamingShot(getFocus())) exitGaming();
});

/* ------------------------------------------------------------------ sounds */

/** One short square-wave beep, for menu moves. */
function blip(freq: number, duration = 0.05, delay = 0): void {
  const audio = getAudio();
  if (!audio) return;
  resume();
  const { ctx, master } = audio;
  const t = ctx.currentTime + 0.01 + delay;
  const osc = ctx.createOscillator();
  osc.type = "square";
  osc.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.035, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

/** A short rising chiptune blip. */
function playPowerUp(): void {
  const audio = getAudio();
  if (!audio) return;
  resume();
  const { ctx, master } = audio;
  const start = ctx.currentTime + 0.02;
  // C5 E5 G5 C6
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    const t = start + i * 0.09;
    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.045, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + 0.18);
  });
}

/** A rising whoosh of filtered noise. */
function playLaunch(): void {
  const audio = getAudio();
  if (!audio) return;
  resume();
  const { ctx, master, noise } = audio;
  const t = ctx.currentTime + 0.01;
  const source = ctx.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 1.4;
  filter.frequency.setValueAtTime(250, t);
  filter.frequency.exponentialRampToValueAtTime(3200, t + 0.7);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.16, t + 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
  source.connect(filter).connect(gain).connect(master);
  source.start(t);
  source.stop(t + 1.15);
}
