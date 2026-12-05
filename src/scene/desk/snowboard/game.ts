import { LH, LW } from "../arcade";
import {
  LEVELS,
  PLATFORM,
  ROWS,
  SPIKES,
  TILE,
  buildLevel,
  isSolid,
  tileAt,
} from "./levels";
import {
  awawaSound,
  clearSound,
  dieSound,
  flakeSound,
  jumpSound,
  loadVoice,
  onsenSound,
  springSound,
  stompSound,
} from "./sound";

/**
 * The snowboarding game: Axel rides to the right on his own. Jump over gaps,
 * spikes and hyraxes, or land on a hyrax to bounce off it. Right goes faster,
 * left slows down. Reach the goal gate to clear a level; level 10 ends at the
 * onsen.
 *
 * Plain state and fixed-step physics (120 steps a second), so it plays the
 * same at any frame rate. view.ts draws it.
 */

const STEP = 1 / 120;
const GRAVITY = 980;
const JUMP_SPEED = 350;
/** Letting go of jump early cuts the jump short. */
const JUMP_CUT = 190;
const SPRING_SPEED = 460;
const STOMP_SPEED = 240;
const MAX_FALL = 420;
const SPEED = { slow: 50, normal: 95, fast: 150 };
const ACCEL = 260;
/** Jump still works this long after riding off an edge, */
const COYOTE = 0.08;
/** and a jump pressed this long before landing still happens. */
const BUFFER = 0.12;
const HYRAX_SPEED = 22;
/** How long a hyrax says "AWAWA!". */
export const SAY_TIME = 1.3;

const SAVE_KEY = "arcade-snowboard-level";

export type Phase = "intro" | "play" | "dead" | "clear" | "onsen" | "ending";

type Body = { x: number; y: number; w: number; h: number; vx: number; vy: number; ground: boolean };

export type Hyrax = Body & {
  hop: boolean;
  dir: -1 | 1;
  awake: boolean;
  saidAt: number;
  /** When it was squashed, or -1. */
  squashAt: number;
  hopAt: number;
  gone: boolean;
};

export type Puff = { x: number; y: number; vx: number; vy: number; at: number; life: number; color: string };
export type Popup = { x: number; y: number; text: string; at: number };

const player = {
  x: 0,
  y: 0,
  w: 10,
  h: 14,
  vx: 0,
  vy: 0,
  ground: false,
  groundAt: -1,
  jumpAt: -1,
  /** The jump can still be cut short (not after a spring). */
  canCut: false,
};

const state = {
  on: false,
  level: buildLevel(1),
  phase: "intro" as Phase,
  phaseAt: 0,
  /** Game seconds; stops while the game is off. */
  clock: 0,
  /** The intro after a fall is short. */
  retry: false,
  score: 0,
  scoreAtStart: 0,
  flakes: 0,
  camX: 0,
  player,
  hyraxes: [] as Hyrax[],
  flakeList: [] as { x: number; y: number; taken: boolean }[],
  springs: [] as { x: number; y: number; pressedAt: number }[],
  puffs: [] as Puff[],
  popups: [] as Popup[],
  input: { left: false, right: false, jump: false },
  lastReal: 0,
  acc: 0,
  lastAwawa: -10,
};

export type SnowState = Readonly<typeof state>;

export function getSnow(): SnowState {
  return state;
}

export function isSnowOn(): boolean {
  return state.on;
}

/** Seconds in the current phase. */
export function phaseTime(): number {
  return state.clock - state.phaseAt;
}

/* --------------------------------------------------------------- progress */

/** The level to start from: the furthest one reached. */
export function savedLevel(): number {
  try {
    const n = Number(localStorage.getItem(SAVE_KEY));
    return Number.isInteger(n) && n >= 1 && n <= LEVELS ? n : 1;
  } catch {
    return 1;
  }
}

function saveLevel(n: number) {
  try {
    localStorage.setItem(SAVE_KEY, String(n));
  } catch {
    // Private mode: progress just isn't kept.
  }
}

/* ------------------------------------------------------------- lifecycle */

export function startSnow(): void {
  loadVoice();
  state.on = true;
  state.score = 0;
  state.lastReal = performance.now() / 1000;
  state.acc = 0;
  Object.assign(state.input, { left: false, right: false, jump: false });
  loadLevel(savedLevel(), false);
}

export function stopSnow(): void {
  state.on = false;
  Object.assign(state.input, { left: false, right: false, jump: false });
}

function setPhase(phase: Phase) {
  state.phase = phase;
  state.phaseAt = state.clock;
}

function loadLevel(n: number, retry: boolean) {
  const level = buildLevel(n);
  state.level = level;
  state.retry = retry;
  state.flakes = 0;
  if (!retry) state.scoreAtStart = state.score;
  state.score = state.scoreAtStart;
  Object.assign(player, {
    x: TILE * 2,
    y: (ROWS - 2) * TILE - player.h,
    vx: 0,
    vy: 0,
    ground: true,
    groundAt: -1,
    jumpAt: -1,
    canCut: false,
  });
  state.hyraxes = level.enemies.map((e) => ({
    x: e.x,
    y: e.y,
    w: 13,
    h: 10,
    vx: 0,
    vy: 0,
    ground: false,
    hop: e.hop,
    dir: -1,
    awake: false,
    saidAt: -10,
    squashAt: -1,
    hopAt: 0,
    gone: false,
  }));
  state.flakeList = level.flakes.map((f) => ({ ...f, taken: false }));
  state.springs = level.springs.map((s) => ({ ...s, pressedAt: -10 }));
  state.puffs = [];
  state.popups = [];
  state.camX = 0;
  setPhase("intro");
}

/* ------------------------------------------------------------------ input */

export type InputResult = "quit" | "handled" | "ignored";

function pressJump(down: boolean): InputResult {
  if (!down) {
    state.input.jump = false;
    return "handled";
  }
  if (state.input.jump) return "handled";
  state.input.jump = true;
  player.jumpAt = state.clock;
  return advance();
}

/** Enter, jump or a tap moves past the intro and the ending. */
function advance(): InputResult {
  const t = phaseTime();
  if (state.phase === "intro" && t > 0.4) setPhase("play");
  if (state.phase === "ending" && t > 1.5) return "quit";
  return "handled";
}

/** A key went down or up. "quit" means go back to the arcade menu. */
export function snowKey(key: string, down: boolean): InputResult {
  switch (key) {
    case "Escape":
    case "Backspace":
      return down ? "quit" : "handled";
    case "ArrowRight":
    case "d":
    case "D":
      state.input.right = down;
      return "handled";
    case "ArrowLeft":
    case "a":
    case "A":
      state.input.left = down;
      return "handled";
    case " ":
    case "ArrowUp":
    case "w":
    case "W":
    case "z":
    case "Z":
      return pressJump(down);
    case "Enter":
      return down ? advance() : "handled";
    default:
      return "ignored";
  }
}

/** The quit button in the top-right corner of the screen (pixels). */
export const QUIT_BOX = { x: LW - 21, y: 1, w: 18, h: 11 };

/** A press or release on the screen, at fractions from the top-left. */
export function snowPointer(fx: number, fy: number, down: boolean): InputResult {
  const x = fx * LW;
  const y = fy * LH;
  const q = QUIT_BOX;
  if (down && x >= q.x - 4 && y <= q.y + q.h + 4) return "quit";
  return pressJump(down);
}

/** Forget held keys, e.g. when the window loses focus. */
export function releaseSnowKeys(): void {
  Object.assign(state.input, { left: false, right: false, jump: false });
}

/* ---------------------------------------------------------------- physics */

/** Moves sideways and stops at walls. True if it hit one. */
function moveX(b: Body, dx: number): boolean {
  const level = state.level;
  b.x += dx;
  const top = Math.floor(b.y / TILE);
  const bottom = Math.floor((b.y + b.h - 0.01) / TILE);
  if (dx > 0) {
    const col = Math.floor((b.x + b.w - 0.01) / TILE);
    for (let r = top; r <= bottom; r++) {
      if (isSolid(level, col, r)) {
        b.x = col * TILE - b.w;
        return true;
      }
    }
  } else if (dx < 0) {
    const col = Math.floor(b.x / TILE);
    for (let r = top; r <= bottom; r++) {
      if (isSolid(level, col, r)) {
        b.x = (col + 1) * TILE;
        return true;
      }
    }
  }
  return false;
}

/** Moves up or down. Lands on ground and on logs (only from above). */
function moveY(b: Body, dy: number): "land" | "bonk" | null {
  const level = state.level;
  const before = b.y + b.h;
  b.y += dy;
  const left = Math.floor(b.x / TILE);
  const right = Math.floor((b.x + b.w - 0.01) / TILE);
  if (dy > 0) {
    const row = Math.floor((b.y + b.h) / TILE);
    for (let c = left; c <= right; c++) {
      const log = tileAt(level, c, row) === PLATFORM && before <= row * TILE + 0.5;
      if (isSolid(level, c, row) || log) {
        b.y = row * TILE - b.h;
        b.vy = 0;
        return "land";
      }
    }
  } else if (dy < 0) {
    const row = Math.floor(b.y / TILE);
    for (let c = left; c <= right; c++) {
      if (isSolid(level, c, row)) {
        b.y = (row + 1) * TILE;
        b.vy = 0;
        return "bonk";
      }
    }
  }
  return null;
}

const overlap = (a: Body, x: number, y: number, w: number, h: number) =>
  a.x < x + w && a.x + a.w > x && a.y < y + h && a.y + a.h > y;

function puff(x: number, y: number, vx: number, vy: number, life: number, color = "#ffffff") {
  if (state.puffs.length > 90) state.puffs.shift();
  state.puffs.push({ x, y, vx, vy, at: state.clock, life, color });
}

function die() {
  if (state.phase !== "play") return;
  setPhase("dead");
  player.vy = -280;
  player.vx = 0;
  dieSound();
}

function updatePlayer(dt: number) {
  const t = state.clock;
  const { input } = state;
  const playing = state.phase === "play";

  let target = SPEED.normal;
  if (playing) {
    if (input.right && !input.left) target = SPEED.fast;
    else if (input.left && !input.right) target = SPEED.slow;
  } else if (state.phase === "onsen") target = 0;
  else if (state.phase === "clear") target = 60;
  const step = (state.phase === "onsen" ? ACCEL * 2 : ACCEL) * dt;
  player.vx += Math.max(-step, Math.min(step, target - player.vx));

  if (playing) {
    const canJump = player.ground || t - player.groundAt <= COYOTE;
    if (player.jumpAt >= 0 && t - player.jumpAt <= BUFFER && canJump) {
      player.vy = -JUMP_SPEED;
      player.ground = false;
      player.groundAt = -1;
      player.jumpAt = -1;
      player.canCut = true;
      jumpSound();
      for (let i = 0; i < 4; i++) puff(player.x + 4, player.y + player.h, -20 - i * 12, -10, 0.3);
    }
    if (!input.jump && player.canCut && player.vy < -JUMP_CUT) player.vy = -JUMP_CUT;
  }
  if (player.vy >= 0) player.canCut = false;

  player.vy = Math.min(MAX_FALL, player.vy + GRAVITY * dt);
  if (moveX(player, player.vx * dt)) player.vx = 0;
  const falling = player.vy;
  const before = player.y + player.h;
  const hit = moveY(player, player.vy * dt);
  const wasGround = player.ground;
  player.ground = hit === "land";
  if (player.ground) player.groundAt = t;
  if (player.ground && !wasGround && falling > 200) {
    for (let i = -2; i <= 2; i++) puff(player.x + 5, player.y + player.h, i * 25, -15, 0.3);
  }

  // Snow spray behind the board.
  if (player.ground && player.vx > 20 && Math.random() < (player.vx > 120 || input.left ? 0.6 : 0.2)) {
    puff(player.x, player.y + player.h - 1, -30 - Math.random() * 40, -30 - Math.random() * 40, 0.35);
  }

  if (player.y > ROWS * TILE + 24) die();
  if (!playing) return;

  // Ice spikes: only their pointy top half hurts.
  const level = state.level;
  const c0 = Math.floor(player.x / TILE);
  const c1 = Math.floor((player.x + player.w) / TILE);
  const r0 = Math.floor(player.y / TILE);
  const r1 = Math.floor((player.y + player.h) / TILE);
  for (let c = c0; c <= c1; c++) {
    for (let r = r0; r <= r1; r++) {
      if (tileAt(level, c, r) === SPIKES && overlap(player, c * TILE + 3, r * TILE + 8, 10, 8)) die();
    }
  }

  // Springs launch you up high and fast, when you ride or land on them.
  for (const s of state.springs) {
    if (player.vy >= 0 && overlap(player, s.x + 2, s.y + 9, 12, 7)) {
      player.y = s.y + 9 - player.h;
      player.vy = -SPRING_SPEED;
      player.vx = Math.max(player.vx, SPEED.fast);
      player.canCut = false;
      s.pressedAt = t;
      springSound();
    }
  }

  // Snowflakes.
  for (const f of state.flakeList) {
    if (!f.taken && overlap(player, f.x - 4, f.y - 4, 8, 8)) {
      f.taken = true;
      state.flakes += 1;
      state.score += 10;
      flakeSound();
      for (let i = 0; i < 5; i++) puff(f.x, f.y, Math.cos(i * 1.26) * 40, Math.sin(i * 1.26) * 40, 0.3, "#9ee8ff");
    }
  }

  // Hyraxes: land on top to squash one, touch one any other way and you fall.
  for (const h of state.hyraxes) {
    if (h.gone || h.squashAt >= 0 || !h.awake) continue;
    if (!overlap(player, h.x + 1, h.y + 2, h.w - 2, h.h - 2)) continue;
    if (player.vy > 30 && before <= h.y + 6) {
      h.squashAt = t;
      player.vy = -(input.jump ? JUMP_SPEED : STOMP_SPEED);
      player.canCut = input.jump;
      state.score += 100;
      state.popups.push({ x: h.x + h.w / 2, y: h.y - 4, text: "+100", at: t });
      stompSound();
    } else die();
  }

  if (level.goalX >= 0 && player.x > level.goalX) {
    setPhase("clear");
    clearSound();
    if (level.n < LEVELS) saveLevel(level.n + 1);
  }
  if (level.onsenX >= 0 && player.x + player.w > level.onsenX - 20) {
    setPhase("onsen");
    onsenSound();
  }
}

function updateHyraxes(dt: number) {
  const t = state.clock;
  const level = state.level;
  for (const h of state.hyraxes) {
    if (h.gone) continue;
    if (h.squashAt >= 0) {
      if (t - h.squashAt > 0.45) h.gone = true;
      continue;
    }
    if (!h.awake) {
      if (h.x > state.camX + LW + 8) continue;
      // It just came on screen: "AWAWA!"
      h.awake = true;
      h.saidAt = t;
      h.hopAt = t + 0.6;
      if (t - state.lastAwawa > 0.6) {
        state.lastAwawa = t;
        awawaSound();
      }
    }
    h.vy = Math.min(MAX_FALL, h.vy + GRAVITY * dt);
    if (h.hop && h.ground && t >= h.hopAt) {
      h.vy = -250;
      h.hopAt = t + 1.3 + Math.random() * 0.6;
    }
    if (moveX(h, h.dir * HYRAX_SPEED * dt)) h.dir = h.dir === -1 ? 1 : -1;
    h.ground = moveY(h, h.vy * dt) === "land";
    // Turn around at edges instead of walking off.
    if (h.ground) {
      const col = Math.floor((h.dir < 0 ? h.x - 1 : h.x + h.w + 1) / TILE);
      const row = Math.floor((h.y + h.h + 1) / TILE);
      if (!isSolid(level, col, row) && tileAt(level, col, row) !== PLATFORM) h.dir = h.dir === -1 ? 1 : -1;
    }
    if (h.y > ROWS * TILE + 24 || h.x + h.w < state.camX - 80) h.gone = true;
  }
}

function step(dt: number) {
  state.clock += dt;
  const t = phaseTime();

  switch (state.phase) {
    case "intro":
      if (t >= (state.retry ? 1 : 2.4)) setPhase("play");
      break;
    case "play":
      updatePlayer(dt);
      updateHyraxes(dt);
      break;
    case "dead":
      // Pop up and fall off the screen, then try again.
      player.vy += GRAVITY * dt;
      player.y += player.vy * dt;
      if (t > 1.5) loadLevel(state.level.n, true);
      break;
    case "clear":
      updatePlayer(dt);
      updateHyraxes(dt);
      if (t > 2.8) loadLevel(state.level.n + 1, false);
      break;
    case "onsen":
      updatePlayer(dt);
      if (t > 2) {
        setPhase("ending");
        saveLevel(1);
      }
      break;
    case "ending":
      break;
  }

  for (const p of state.puffs) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 120 * dt;
  }
  state.puffs = state.puffs.filter((p) => state.clock - p.at < p.life);
  state.popups = state.popups.filter((p) => state.clock - p.at < 0.8);

  if (state.phase !== "dead") {
    const max = state.level.cols * TILE - LW;
    state.camX = Math.max(0, Math.min(max, player.x + player.w / 2 - LW * 0.35));
  }
}

/** Runs the game up to now. Call once per drawn frame. */
export function updateSnow(): void {
  if (!state.on) return;
  const now = performance.now() / 1000;
  state.acc += Math.min(0.05, Math.max(0, now - state.lastReal));
  state.lastReal = now;
  while (state.acc >= STEP) {
    step(STEP);
    state.acc -= STEP;
  }
}
