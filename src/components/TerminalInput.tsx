import { useEffect, useRef, useSyncExternalStore } from "react";
import { clearFocus, getFocus, subscribeFocus } from "../scene/cameraFocus";
import {
  browseHistory,
  closeTerminal,
  getTerminal,
  getTerminalVersion,
  registerTerminalFocus,
  setTerminalInput,
  submitTerminal,
  subscribeTerminal,
} from "../scene/desk/terminal";
import { playKeystroke } from "../scene/desk/typingSound";

/**
 * The keyboard side of the monitor's terminal.
 *
 * A real input, kept out of sight, so typing works the normal way (keyboard,
 * paste, screen readers). The screen texture draws what it holds.
 */
export function TerminalInput() {
  const input = useRef<HTMLInputElement>(null);
  useSyncExternalStore(subscribeTerminal, getTerminalVersion, getTerminalVersion);
  const focus = useSyncExternalStore(subscribeFocus, getFocus, () => null);
  const term = getTerminal();

  // Lets the monitor's click focus the input inside the same click.
  useEffect(
    () => registerTerminalFocus(() => input.current?.focus({ preventScroll: true })),
    [],
  );

  // The camera left the screen (Esc, the chip's button, another object): close.
  useEffect(() => {
    if (term.open && focus?.id !== "terminal") {
      closeTerminal();
      input.current?.blur();
    }
  }, [focus, term.open]);

  // A click on the 3D scene would take focus away; give it back.
  useEffect(() => {
    if (!term.open) return;
    const refocus = (event: PointerEvent) => {
      if ((event.target as Element | null)?.tagName !== "CANVAS") return;
      requestAnimationFrame(() => {
        if (getTerminal().open) input.current?.focus({ preventScroll: true });
      });
    };
    window.addEventListener("pointerup", refocus);
    return () => window.removeEventListener("pointerup", refocus);
  }, [term.open]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      playKeystroke();
      if (submitTerminal() === "exit") {
        closeTerminal();
        clearFocus();
        input.current?.blur();
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      browseHistory(-1);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      browseHistory(1);
    }
  };

  // Read the newest output aloud: everything after the last command line.
  const lastCmd = term.lines.map((l) => l.tone).lastIndexOf("cmd");
  const latest = term.lines
    .slice(lastCmd + 1)
    .map((l) => l.text)
    .join(". ");

  return (
    <>
      <input
        ref={input}
        className="terminal-input"
        aria-label="Terminal. Type help for commands, Escape to leave."
        aria-hidden={!term.open}
        tabIndex={term.open ? 0 : -1}
        value={term.input}
        onChange={(event) => {
          setTerminalInput(event.target.value);
          playKeystroke();
        }}
        onKeyDown={onKeyDown}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
      />
      <p className="visually-hidden" aria-live="polite">
        {term.open ? latest : ""}
      </p>
    </>
  );
}
