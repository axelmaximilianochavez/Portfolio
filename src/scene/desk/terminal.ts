import { CONTACT_EMAIL, experience } from "../../data/experience";
import { SOURCE_URL, profiles } from "../../data/links";
import { projects } from "../../data/projects";
import { skills } from "../../data/skills";
import { HOME_EGGS } from "../../lib/eggs";
import { cheer } from "./gesture";
import { toggleLights } from "./lights";
import { toggleLofi } from "./lofi";
import { bumpNeon } from "./neon";
import { spinChair } from "./chairSpin";

/**
 * The terminal on the monitor: click the screen, type commands.
 *
 * Plain state outside React. The screen texture draws it, and the hidden DOM
 * input (TerminalInput) types into it. `version` changes on every edit, so the
 * screen knows when to redraw.
 */
export type Tone = "cmd" | "out" | "accent" | "dim" | "err";
export type Line = { text: string; tone: Tone };

export const PROMPT = "axel@desk ~ % ";

const WELCOME: Line[] = [
  { text: "Welcome to Axel's desk.", tone: "accent" },
  { text: "Type 'help' to see what you can do. Esc to leave.", tone: "dim" },
  { text: "", tone: "out" },
];

const state = {
  open: false,
  input: "",
  lines: [...WELCOME],
  history: [] as string[],
  /** Position while browsing history with the arrow keys. */
  cursor: 0,
  version: 0,
};

const listeners = new Set<() => void>();

function changed() {
  state.version += 1;
  for (const listener of listeners) listener();
}

export function getTerminal(): Readonly<typeof state> {
  return state;
}

export function getTerminalVersion(): number {
  return state.version;
}

export function subscribeTerminal(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Set by TerminalInput, so opening can focus the input inside the same click. */
let focusInput: () => void = () => {};
export function registerTerminalFocus(fn: () => void): () => void {
  focusInput = fn;
  return () => {
    focusInput = () => {};
  };
}

export function openTerminal(): void {
  if (!state.open) {
    state.open = true;
    changed();
  }
  focusInput();
}

export function closeTerminal(): void {
  if (!state.open) return;
  state.open = false;
  changed();
}

export function setTerminalInput(value: string): void {
  // One line only, and short enough to fit on the screen.
  state.input = value.replace(/[\r\n]/g, "").slice(0, 60);
  changed();
}

export function browseHistory(step: -1 | 1): void {
  if (state.history.length === 0) return;
  state.cursor = Math.min(state.history.length, Math.max(0, state.cursor + step));
  state.input = state.history[state.cursor] ?? "";
  changed();
}

/* ---------------------------------------------------------------- commands */

const out = (text: string): Line => ({ text, tone: "out" });
const dim = (text: string): Line => ({ text, tone: "dim" });
const accent = (text: string): Line => ({ text, tone: "accent" });
const err = (text: string): Line => ({ text, tone: "err" });

type Command = {
  help: string;
  /** Not shown by 'help'. 'secrets ls' lists these. */
  secret?: boolean;
  run: (args: string[]) => Line[] | "clear" | "exit";
};

const list = (filter: (name: string, c: Command) => boolean) =>
  Object.entries(COMMANDS)
    .filter(([name, c]) => filter(name, c))
    .map(([name, c]) => out(`  ${name.padEnd(10)}${c.help}`));

/** Files that 'cat' can read. 'ls' shows the same names. */
const FILES: Record<string, () => Line[]> = {
  "about.txt": () => [
    out("Axel Chavez. Full stack engineer in Tokyo."),
    out("Builds web apps, and desks like this one, in TypeScript."),
  ],
  "secrets.txt": () => [
    accent("secrets.txt"),
    out("  1. no 3D model files here. the whole desk is code."),
    out("  2. the lofi radio is made live in your browser. no mp3."),
    out("  3. the developer's head follows your mouse."),
    out(`  4. ${HOME_EGGS.length} easter eggs hide on this desk. click everything.`),
    dim("more secret commands: secrets ls"),
  ],
};

const COMMANDS: Record<string, Command> = {
  help: {
    help: "list commands",
    run: () => [
      accent("Commands"),
      ...list((_, c) => !c.secret),
      dim("There may be a few secret ones too. Type 'secrets ls'."),
    ],
  },
  whoami: {
    help: "who is Axel",
    run: () => [
      accent("Axel Chavez"),
      out("Full stack engineer in Tokyo."),
      out("TypeScript from schema to shader."),
      dim("Try 'work' or 'projects'."),
    ],
  },
  work: {
    help: "where I have worked",
    run: () =>
      experience.slice(0, 6).map((p) =>
        out(`  ${p.company.padEnd(16)}${p.current ? "now" : (p.period ?? "")}`),
      ),
  },
  projects: {
    help: "things I build after hours",
    run: () => projects.map((p) => out(`  ${p.name.padEnd(18)}${p.tagline.en}`)),
  },
  skills: {
    help: "tools I use",
    run: () =>
      skills.slice(0, 4).map((g) => {
        const name = g.label.replace("skills.", "");
        return out(`  ${name.padEnd(10)}${g.items.slice(0, 4).join(", ")}`);
      }),
  },
  contact: {
    help: "how to reach me",
    run: () => [
      out(`  email     ${CONTACT_EMAIL}`),
      ...profiles.map((p) => out(`  ${p.label.toLowerCase().padEnd(10)}${p.href.replace("https://", "")}`)),
    ],
  },
  source: {
    help: "this site's code",
    run: () => [out(`  ${SOURCE_URL.replace("https://", "")}`)],
  },
  music: {
    help: "play or stop the lofi radio",
    run: () => [out(toggleLofi() ? "♪ lofi radio on" : "lofi radio off")],
  },
  lights: {
    help: "switch the room lights",
    run: () => [out(toggleLights() ? "lights on" : "lights off. nice, right?")],
  },
  spin: {
    help: "spin the chair",
    run: () => {
      spinChair();
      return [out("wheee!")];
    },
  },
  neon: {
    help: "change the neon sign",
    run: () => {
      bumpNeon();
      return [out("bzzt.")];
    },
  },
  game: {
    help: "enter gaming mode",
    run: () => {
      // Loaded on demand, so pages without the desk don't download the arcade.
      void import("./gaming").then(({ enterGaming }) => enterGaming());
      return [accent("entering gaming mode...")];
    },
  },
  clear: { help: "clear the screen", run: () => "clear" },
  exit: { help: "leave the terminal", run: () => "exit" },

  // Secret ones, not listed in help.
  secrets: {
    help: "",
    secret: true,
    run: ([sub]) => {
      if (sub && sub !== "ls") return [err("usage: secrets ls")];
      return [accent("Secret commands"), ...list((name, c) => !!c.secret && name !== "secrets")];
    },
  },
  ls: { help: "list files", secret: true, run: () => [out("about.txt  projects/  secrets.txt")] },
  cat: {
    help: "read a file. try 'cat secrets.txt'",
    secret: true,
    run: ([file]) => {
      if (!file) return [err("usage: cat <file>. try 'ls'")];
      const name = file.replace(/\/$/, "");
      if (name === "projects") return [err("cat: projects/: is a folder. try 'projects'")];
      // Also accept the name without ".txt".
      const read = FILES[name] ?? FILES[`${name}.txt`];
      return read ? read() : [err(`cat: ${file}: no such file`)];
    },
  },
  sudo: {
    help: "get admin rights",
    secret: true,
    run: () => [err("nice try. you are not in the sudoers file.")],
  },
  hire: {
    help: "the best command",
    secret: true,
    run: () => {
      cheer();
      return [accent("Great choice."), out(`  ${CONTACT_EMAIL}`)];
    },
  },
  coffee: { help: "take a break", secret: true, run: () => [out("☕ brewing... done. back to work.")] },
};

/** What a scene action should do after running, for the input component. */
export type SubmitResult = "ok" | "exit";

export function submitTerminal(): SubmitResult {
  const raw = state.input.trim();
  state.input = "";
  state.lines.push({ text: PROMPT + raw, tone: "cmd" });

  if (raw) {
    state.history.push(raw);
    state.cursor = state.history.length;

    const [name, ...args] = raw.toLowerCase().split(/\s+/);
    const command = COMMANDS[name];
    const result = command
      ? command.run(args)
      : [err(`command not found: ${name}. try 'help'`)];

    if (result === "clear") state.lines = [];
    else if (result === "exit") {
      changed();
      return "exit";
    } else state.lines.push(...result);
  }

  // Keep only what can still be scrolled into view.
  if (state.lines.length > 60) state.lines = state.lines.slice(-60);
  changed();
  return "ok";
}
