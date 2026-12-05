import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace } from "three";
import { isReducedMotion, lite } from "@/scene/quality";
import { drawGame } from "./gameView";
import { gamingLaunchTime, gamingTime, getGamingVersion, isArcadeOn, isGaming } from "./gaming";
import { drawGaming } from "./gamingView";
import { drawSpace } from "./spaceView";
import { drawTravel } from "./travelView";
import { PROMPT, getTerminal, type Tone } from "./terminal";

/**
 * The monitor's contents, drawn to a 2D canvas and fed to the scene as a
 * CanvasTexture.
 *
 * Why a canvas and not drei's <Html>: <Html> renders real DOM in an overlay
 * *outside* the WebGL pass, so it receives neither bloom nor tone mapping and
 * reads as a sticker floating in front of the monitor. A canvas texture on an
 * emissive material is part of the render, so the screen glows into the
 * bloom pipeline and lights the desk.
 *
 * Left half: an editor typing itself out. Right half: a live-looking dashboard.
 * Project variants: "game" (ChillRoom) types C# next to a game view, and
 * "travel" (Landfall) types Landfall's split code next to a trip map, and
 * "space" (Holocron Archive) types its starfield next to a galaxy and a ship.
 */

export type ScreenVariant = "web" | "game" | "travel" | "space";

/**
 * 2.4:1 to match the 38" ultrawide's 3840×1600 panel. Half resolution, which is
 * plenty — the screen never occupies more than ~600px of viewport.
 */
const W = 2400;
const H = 1000;

/**
 * Pane split. An ultrawide isn't two equal halves: the editor gets the larger
 * share and the browser sits beside it, which is how the extra width actually
 * gets used.
 */
const EDITOR_W = 1400;
const DASH_X = EDITOR_W;
const DASH_W = W - EDITOR_W;

/* ------------------------------------------------------------------ editor */

/**
 * Much bigger than physically accurate, on purpose.
 *
 * A real 38" ultrawide runs about 4300 px/m, so an editor font is ~6.5mm tall —
 * 18px on this texture. But the panel only occupies ~505 viewport pixels at the
 * closest camera shot, so the texture is displayed at roughly 0.21 scale: 18px
 * would land at 4 screen pixels and 30px at 6, both illegible. 38px gives ~8,
 * which is where the code actually reads.
 *
 * The cost is line count — about 17 visible instead of a realistic 40 — so the
 * editor reads as heavily zoomed. That's the right trade: an unreadable screen
 * is the one thing this scene can't afford.
 */
const FONT_SIZE = 38;
const LINE_HEIGHT = 54;
const GUTTER = 108;
const PAD_TOP = 38;
const VISIBLE_LINES = Math.floor((H - PAD_TOP * 2) / LINE_HEIGHT);

/** Characters per second. */
const TYPE_SPEED = 42;
/** Seconds to hold the finished file before looping. */
const HOLD = 2.6;

const COLORS = {
  bg: "#0d1117",
  gutterFg: "#484f58",
  plain: "#c9d1d9",
  comment: "#8b949e",
  string: "#a5d6ff",
  keyword: "#ff7b72",
  tag: "#7ee787",
  number: "#79c0ff",
  ident: "#d2a8ff",
  caret: "#58a6ff",
};

const TSX_SOURCE = `// scene/desk/Monitor.tsx
import { useFrame } from '@react-three/fiber'
import { useScreenTexture } from './useScreenTexture'

export function Monitor({ glow = 1.8 }) {
  const screen = useScreenTexture()
  const light = useRef(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    light.current.intensity = glow + Math.sin(t * 2) * 0.04
  })

  return (
    <group position={[0, 0.44, -0.32]}>
      <mesh castShadow>
        <boxGeometry args={[1.12, 0.66, 0.03]} />
        <meshStandardMaterial color="#15161a" roughness={0.5} />
      </mesh>

      <mesh position={[0, 0, 0.017]}>
        <planeGeometry args={[1.06, 0.6]} />
        <meshStandardMaterial
          color="#000000"
          emissive="#ffffff"
          emissiveMap={screen}
          emissiveIntensity={glow}
        />
      </mesh>

      <pointLight ref={light} position={[0, 0, 0.4]} distance={3} />
    </group>
  )
}`;

/** From Landfall's lib/split.ts, wrapped to fit the pane. */
const SPLIT_SOURCE = `// lib/split.ts
export type Share = { personId: string; shareAmountMinor: number };

/** Remainder goes to the earliest people in the list. */
export function splitEqually(
  amountMinor: number,
  personIds: string[],
): Share[] {
  if (personIds.length === 0) return [];

  const negative = amountMinor < 0;
  const abs = Math.abs(amountMinor);
  const base = Math.floor(abs / personIds.length);
  const remainder = abs - base * personIds.length;

  return personIds.map((personId, index) => {
    const amount = base + (index < remainder ? 1 : 0);
    return { personId, shareAmountMinor: negative ? -amount : amount };
  });
}`;

/** From Holocron Archive's starfield-scene.svelte, shortened. */
const STARFIELD_SOURCE = `// lib/components/starfield-scene.svelte
<script lang="ts">
  import { T, useTask } from '@threlte/core';

  let { speed = 15 }: { speed?: number } = $props();

  const COUNT = 2500;
  const SPREAD = 600;
  const DEPTH = 1000;

  useTask((delta) => {
    for (let i = 0; i < COUNT; i++) {
      const z = i * 3 + 2;
      positions[z] += speed * delta;
      // once a star passes the camera, send it back
      if (positions[z] > 0) {
        positions[i * 3] = randomSpread();
        positions[i * 3 + 1] = randomSpread();
        positions[z] -= DEPTH;
      }
    }
    geometry.attributes.position.needsUpdate = true;
  });
</script>

<T.Points {geometry}>
  <T.PointsMaterial size={2} map={texture} transparent />
</T.Points>`;

const CS_SOURCE = `// Assets/Scripts/Lobby/SofaSeat.cs
using UnityEngine;

public class SofaSeat : MonoBehaviour
{
    [SerializeField] Transform seat;
    PlayerController occupant;

    public bool IsFree => occupant == null;

    public void Sit(PlayerController player)
    {
        if (!IsFree) return;
        occupant = player;
        player.transform.position = seat.position;
        player.SetSeated(true);
    }

    public void Stand()
    {
        if (IsFree) return;
        occupant.SetSeated(false);
        occupant = null;
    }
}`;

type Token = { text: string; color: string };
type Line = { tokens: Token[]; length: number };

/**
 * Deliberately small lexer — just enough to colour a fixed snippet. Ordered
 * alternation: comments and strings must win over identifiers.
 */
const LEX =
  /(\/\/[^\n]*)|('[^']*'|"[^"]*"|`[^`]*`)|\b(import|from|export|function|const|let|return|new|useRef|useFrame|useScreenTexture|using|public|private|class|void|var|bool|float|int|if|null|true|false|foreach|in|this|type)\b|(<\/?[A-Za-z][\w.]*|\/>)|\b(\d+\.?\d*)\b|([A-Za-z_$][\w$]*)/g;

function tokenize(line: string): Token[] {
  const tokens: Token[] = [];
  let last = 0;

  for (const m of line.matchAll(LEX)) {
    const at = m.index;
    if (at > last) tokens.push({ text: line.slice(last, at), color: COLORS.plain });

    const color = m[1]
      ? COLORS.comment
      : m[2]
        ? COLORS.string
        : m[3]
          ? COLORS.keyword
          : m[4]
            ? COLORS.tag
            : m[5]
              ? COLORS.number
              : COLORS.ident;

    tokens.push({ text: m[0], color });
    last = at + m[0].length;
  }

  if (last < line.length) tokens.push({ text: line.slice(last), color: COLORS.plain });
  return tokens;
}

/** A snippet ready to type out. */
type Program = { lines: Line[]; total: number; cycle: number };

function makeProgram(source: string): Program {
  const lines = source.split("\n").map((raw) => ({ tokens: tokenize(raw), length: raw.length }));
  const total = lines.reduce((sum, l) => sum + l.length, 0);
  // Seconds for one full type-out plus hold.
  return { lines, total, cycle: total / TYPE_SPEED + HOLD };
}

const PROGRAMS: Record<ScreenVariant, Program> = {
  web: makeProgram(TSX_SOURCE),
  game: makeProgram(CS_SOURCE),
  travel: makeProgram(SPLIT_SOURCE),
  space: makeProgram(STARFIELD_SOURCE),
};

function drawEditor(
  ctx: CanvasRenderingContext2D,
  time: number,
  charW: number,
  { lines, total, cycle }: Program,
) {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, EDITOR_W, H);

  // Clip to the pane. At this font size a long line is wider than the editor,
  // and without this it would draw straight over the browser beside it.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, EDITOR_W, H);
  ctx.clip();

  const typed = Math.min(total, Math.floor((time % cycle) * TYPE_SPEED));

  // Which line the caret is on, so the view can follow it.
  let frontier = 0;
  let acc = 0;
  for (let i = 0; i < lines.length; i++) {
    if (acc + lines[i].length >= typed) {
      frontier = i;
      break;
    }
    acc += lines[i].length;
    frontier = i;
  }

  const first = Math.max(0, frontier - (VISIBLE_LINES - 6));
  let remaining = typed;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const take = Math.min(remaining, line.length);
    const row = i - first;

    if (row >= 0 && row < VISIBLE_LINES && take >= 0) {
      const y = PAD_TOP + row * LINE_HEIGHT + FONT_SIZE;

      ctx.fillStyle = COLORS.gutterFg;
      ctx.textAlign = "right";
      ctx.fillText(String(i + 1), GUTTER - 12, y);
      ctx.textAlign = "left";

      let col = 0;
      let budget = take;
      for (const token of line.tokens) {
        if (budget <= 0) break;
        const slice = token.text.slice(0, budget);
        ctx.fillStyle = token.color;
        ctx.fillText(slice, GUTTER + col * charW, y);
        col += token.text.length;
        budget -= slice.length;
      }

      // Block caret on the frontier line, blinking once the file is complete.
      if (i === frontier && (typed < total || Math.floor(time * 2) % 2 === 0)) {
        const caretCol = Math.min(take, line.length);
        ctx.fillStyle = COLORS.caret;
        ctx.fillRect(GUTTER + caretCol * charW, y - FONT_SIZE + 3, 2, FONT_SIZE + 2);
      }
    }

    remaining -= take;
    if (remaining <= 0) break;
  }

  ctx.restore();
}

/* ---------------------------------------------------------------- terminal */

const TERM: Record<Tone | "prompt" | "bg" | "bar", string> = {
  bg: "#090c11",
  bar: "#161b22",
  prompt: "#58a6ff",
  cmd: "#e6edf3",
  out: "#c9d1d9",
  accent: "#7ee787",
  dim: "#8b949e",
  err: "#ff7b72",
};

/** Splits text into rows of at most `cols` characters, breaking at spaces. */
function wrap(text: string, cols: number): string[] {
  const rows: string[] = [];
  let rest = text;
  while (rest.length > cols) {
    let cut = rest.lastIndexOf(" ", cols);
    // No good space: cut the word.
    if (cut < cols * 0.4) cut = cols;
    rows.push(rest.slice(0, cut));
    rest = "  " + rest.slice(cut).trimStart();
  }
  rows.push(rest);
  return rows;
}

/** The terminal, drawn in the editor's pane while it is open. */
function drawTerminal(ctx: CanvasRenderingContext2D, time: number, charW: number) {
  const term = getTerminal();
  const BAR_H = 64;
  const PAD_X = 40;

  ctx.fillStyle = TERM.bg;
  ctx.fillRect(0, 0, EDITOR_W, H);

  // Title bar with the three window dots.
  ctx.fillStyle = TERM.bar;
  ctx.fillRect(0, 0, EDITOR_W, BAR_H);
  ["#ff5f57", "#febc2e", "#28c840"].forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(32 + i * 30, BAR_H / 2, 9, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = TERM.dim;
  ctx.textAlign = "center";
  ctx.fillText("axel@desk — zsh", EDITOR_W / 2, BAR_H / 2 + 13);
  ctx.textAlign = "left";

  const cols = Math.floor((EDITOR_W - PAD_X * 2) / charW);
  type Row = { text: string; tone: Tone; prompt: number };
  const rows: Row[] = [];
  for (const line of term.lines) {
    const prompt = line.tone === "cmd" ? PROMPT.length : 0;
    wrap(line.text, cols).forEach((text, i) =>
      rows.push({ text, tone: line.tone, prompt: i === 0 ? prompt : 0 }),
    );
  }
  const live = wrap(PROMPT + term.input, cols);
  live.forEach((text, i) => rows.push({ text, tone: "cmd", prompt: i === 0 ? PROMPT.length : 0 }));

  const top = BAR_H + 26;
  const fit = Math.floor((H - top - 16) / LINE_HEIGHT);
  const shown = rows.slice(-fit);

  shown.forEach((row, i) => {
    const y = top + i * LINE_HEIGHT + FONT_SIZE;
    if (row.prompt > 0) {
      ctx.fillStyle = TERM.prompt;
      ctx.fillText(row.text.slice(0, row.prompt), PAD_X, y);
    }
    ctx.fillStyle = TERM[row.tone];
    ctx.fillText(row.text.slice(row.prompt), PAD_X + row.prompt * charW, y);
  });

  // Blinking block caret after the input.
  if (isReducedMotion() || Math.floor(time * 2) % 2 === 0) {
    const last = live[live.length - 1];
    const y = top + (shown.length - 1) * LINE_HEIGHT + FONT_SIZE;
    ctx.fillStyle = TERM.prompt;
    ctx.fillRect(PAD_X + last.length * charW, y - FONT_SIZE + 6, charW * 0.6, FONT_SIZE);
  }
}

/* --------------------------------------------------------------- dashboard */

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function drawDashboard(
  ctx: CanvasRenderingContext2D,
  time: number,
  accent: string,
) {
  const x0 = DASH_X;

  // Everything below is scaled by S. The texture went from 1509 px/m on the old
  // 16:9 panel to 2694 px/m on this one, so unscaled UI would render at a bit
  // over half its former physical size and read as a doll's-house browser.
  const S = 1.78;

  // Browser chrome
  const chromeH = 44 * S;
  ctx.fillStyle = "#16181d";
  ctx.fillRect(x0, 0, DASH_W, chromeH);
  ctx.fillStyle = "#30363d";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x0 + (22 + i * 18) * S, chromeH / 2, 5.5 * S, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#22262c";
  roundRect(ctx, x0 + 78 * S, 12 * S, 300 * S, 20 * S, 10 * S);
  ctx.fillStyle = "#6e7681";
  ctx.font = `${Math.round(12 * S)}px ui-monospace, monospace`;
  ctx.fillText("localhost:5173", x0 + 92 * S, 26 * S);

  // Page body
  ctx.fillStyle = "#0f1116";
  ctx.fillRect(x0, chromeH, DASH_W, H - chromeH);

  // Sidebar
  const sidebar = 64 * S;
  ctx.fillStyle = "#13161b";
  ctx.fillRect(x0, chromeH, sidebar, H - chromeH);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i === 1 ? accent : "#2a3038";
    roundRect(ctx, x0 + 20 * S, (94 + i * 46) * S, 24 * S, 24 * S, 7 * S);
  }

  const px = x0 + 92 * S;
  const pw = DASH_W - 92 * S - 30 * S;

  // Heading
  ctx.fillStyle = "#e6edf3";
  ctx.font = `600 ${Math.round(26 * S)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.fillText("Overview", px, 112 * S);
  ctx.fillStyle = "#2a3038";
  roundRect(ctx, px, 128 * S, 130 * S, 8 * S, 4 * S);

  // KPI tiles — numbers tick so the panel never looks frozen
  const gap = 12 * S;
  const tileW = (pw - gap * 2) / 3;
  const tileTop = 160 * S;
  const tileH = 84 * S;
  const stats = [
    { label: "Requests", base: 128, amp: 12 },
    { label: "p95", base: 42, amp: 6 },
    { label: "Errors", base: 3, amp: 2 },
  ];
  stats.forEach((stat, i) => {
    const tx = px + i * (tileW + gap);
    ctx.fillStyle = "#15181e";
    roundRect(ctx, tx, tileTop, tileW, tileH, 10 * S);

    const value = Math.round(stat.base + Math.sin(time * 0.9 + i * 1.7) * stat.amp);
    ctx.fillStyle = "#8b949e";
    ctx.font = `${Math.round(11 * S)}px ui-sans-serif, system-ui, sans-serif`;
    ctx.fillText(stat.label.toUpperCase(), tx + 16 * S, tileTop + 26 * S);
    ctx.fillStyle = i === 2 ? "#ff7b72" : "#e6edf3";
    ctx.font = `600 ${Math.round(28 * S)}px ui-sans-serif, system-ui, sans-serif`;
    ctx.fillText(String(value), tx + 16 * S, tileTop + 62 * S);
  });

  // Line chart
  const cy = tileTop + tileH + 24 * S;
  const ch = 230 * S;
  ctx.fillStyle = "#15181e";
  roundRect(ctx, px, cy, pw, ch, 10 * S);

  const gx = px + 20 * S;
  const gw = pw - 40 * S;
  const gTop = cy + 28 * S;
  const gh = ch - 56 * S;

  ctx.strokeStyle = "#21262d";
  ctx.lineWidth = 1 * S;
  for (let i = 0; i <= 3; i++) {
    const y = gTop + (gh / 3) * i;
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx + gw, y);
    ctx.stroke();
  }

  const plot = (i: number) => {
    const t = i / 40;
    return (
      Math.sin(t * 3 + time * 0.8) * 0.3 + Math.sin(t * 7.3 + time * 0.45) * 0.16 + 0.5
    );
  };

  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const x = gx + (gw / 40) * i;
    const y = gTop + gh - plot(i) * gh;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5 * S;
  ctx.stroke();

  // Area fill under the curve
  ctx.lineTo(gx + gw, gTop + gh);
  ctx.lineTo(gx, gTop + gh);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, gTop, 0, gTop + gh);
  grad.addColorStop(0, `${accent}44`);
  grad.addColorStop(1, `${accent}00`);
  ctx.fillStyle = grad;
  ctx.fill();

  // Rows, scrolling slowly
  const rowTop = cy + ch + 26 * S;
  const rowH = 44 * S;
  const scroll = (time * 14 * S) % rowH;
  ctx.save();
  ctx.beginPath();
  ctx.rect(px, rowTop, pw, H - rowTop - 20 * S);
  ctx.clip();
  for (let i = 0; i < 8; i++) {
    const y = rowTop + i * rowH - scroll;
    ctx.fillStyle = i % 2 === 0 ? "#13161b" : "#111419";
    ctx.fillRect(px, y, pw, rowH - 4 * S);
    ctx.fillStyle = "#2a3038";
    roundRect(ctx, px + 16 * S, y + 16 * S, (90 + ((i * 37) % 70)) * S, 8 * S, 4 * S);
    ctx.fillStyle = i % 3 === 0 ? accent : "#2a3038";
    roundRect(ctx, px + pw - 70 * S, y + 14 * S, 48 * S, 12 * S, 6 * S);
  }
  ctx.restore();
}

/* -------------------------------------------------------------------- hook */

/** Redraws per second. 60 would waste CPU on 2D canvas work nothing can see. */
const FPS = lite ? 9 : 18;
/** Gaming mode moves fast and fills the view, so it gets more. */
const GAMING_FPS = lite ? 15 : 30;

/**
 * Canvas size vs. the W×H layout. On phones the screen is small on the page,
 * so half size looks the same and costs a quarter to draw and upload.
 */
const RES = lite ? 0.5 : 1;

export function useScreenTexture(accent: string, variant: ScreenVariant = "web") {
  const maxAnisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy());

  const { texture, ctx, charW } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = W * RES;
    canvas.height = H * RES;

    const context = canvas.getContext("2d")!;
    // Drawing code keeps using W×H units.
    context.scale(RES, RES);
    context.font = `${FONT_SIZE}px ui-monospace, "SF Mono", Menlo, monospace`;
    context.textBaseline = "alphabetic";

    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = Math.min(8, maxAnisotropy);

    return { texture: tex, ctx: context, charW: context.measureText("M").width };
  }, [maxAnisotropy]);

  // Keep the latest accent without rebuilding the canvas.
  const accentRef = useRef(accent);
  accentRef.current = accent;

  /**
   * Seeded past the end of the typing animation when motion is reduced.
   *
   * The screen is drawn exactly once in that mode, and at t=0 the typewriter has
   * revealed no characters yet — a still frame of an empty editor, which reads as
   * a texture that failed to load. Starting at total / TYPE_SPEED puts the
   * single frame at the moment the code is fully typed out.
   */
  const start = () => (isReducedMotion() ? PROGRAMS[variant].total / TYPE_SPEED : 0);
  const elapsed = useRef(start());
  const sinceDraw = useRef(Infinity);
  /** Under reduced motion the screen is painted once and then left alone. */
  const drawn = useRef(false);
  /** Last variant drawn. A new one starts typing from the top. */
  const shown = useRef(variant);
  /** Last terminal state drawn, so typing redraws at once. */
  const termVersion = useRef(-1);
  /** Same for gaming mode turning on or off. */
  const gamingVersion = useRef(-1);

  useEffect(() => () => texture.dispose(), [texture]);

  useFrame((_state, delta) => {
    if (shown.current !== variant) {
      shown.current = variant;
      elapsed.current = start();
      sinceDraw.current = Infinity;
      drawn.current = false;
    }

    // One frame is still required — an undrawn canvas texture is a black panel,
    // and the monitor is the scene's main light source. So this draws once and
    // then stops, rather than never drawing.
    const term = getTerminal();
    const changed =
      term.version !== termVersion.current || getGamingVersion() !== gamingVersion.current;
    if (isReducedMotion() && drawn.current && !changed) return;
    // The arcade draws on its own texture (useArcadeTexture); this one rests.
    if (isArcadeOn()) return;

    elapsed.current += delta;
    sinceDraw.current += delta;
    if (sinceDraw.current < 1 / (isGaming() ? GAMING_FPS : FPS) && !changed) return;
    sinceDraw.current = 0;
    drawn.current = true;
    termVersion.current = term.version;
    gamingVersion.current = getGamingVersion();

    // Gaming mode takes the whole screen.
    if (isGaming()) {
      drawGaming(ctx, gamingTime(), gamingLaunchTime(), W, H, isReducedMotion());
      texture.needsUpdate = true;
      return;
    }

    ctx.font = `${FONT_SIZE}px ui-monospace, "SF Mono", Menlo, monospace`;
    if (term.open) drawTerminal(ctx, elapsed.current, charW);
    else drawEditor(ctx, elapsed.current, charW, PROGRAMS[variant]);
    if (variant === "game") drawGame(ctx, elapsed.current, accentRef.current, DASH_X, DASH_W, H);
    else if (variant === "travel")
      drawTravel(ctx, elapsed.current, accentRef.current, DASH_X, DASH_W, H);
    else if (variant === "space")
      drawSpace(ctx, elapsed.current, accentRef.current, DASH_X, DASH_W, H);
    else drawDashboard(ctx, elapsed.current, accentRef.current);
    texture.needsUpdate = true;
  });

  return texture;
}
