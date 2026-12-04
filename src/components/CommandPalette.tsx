import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../i18n/context";
import { fuzzyScore } from "../lib/fuzzy";
import { palette, usePaletteOpen } from "./paletteStore";
import { useCommands, type Command } from "./useCommands";

/**
 * How much a match outside the visible label is discounted. A query should
 * prefer the command whose *name* it matches over one that merely lists it as a
 * synonym, otherwise typing "keyboard" ranks the gaming PC (keyword "computer")
 * alongside the keyboard itself.
 */
const DETAIL_WEIGHT = 0.75;
const KEYWORD_WEIGHT = 0.55;

function bestScore(query: string, command: Command): number | null {
  const label = fuzzyScore(query, command.label);
  const detail = command.detail ? fuzzyScore(query, command.detail) : null;
  const keyword = command.keywords ? fuzzyScore(query, command.keywords) : null;

  const candidates = [
    label,
    detail === null ? null : detail * DETAIL_WEIGHT,
    keyword === null ? null : keyword * KEYWORD_WEIGHT,
  ].filter((value): value is number => value !== null);

  return candidates.length ? Math.max(...candidates) : null;
}

/**
 * ⌘K command palette.
 *
 * Built on the ARIA combobox pattern rather than as a list of buttons: focus
 * never leaves the input, and the highlighted row is communicated with
 * `aria-activedescendant`. That is what makes type-and-arrow work — if each row
 * were a real focus target, every keystroke would fight the browser's own focus
 * handling, and the input would lose the caret as soon as you pressed Down.
 *
 * It also happens to trap focus for free: there is exactly one focusable element
 * inside the dialog, so there is nowhere for Tab to escape to.
 */
export function CommandPalette() {
  const open = usePaletteOpen();
  const { t } = useI18n();
  const commands = useCommands();

  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  /** Where focus was before the palette opened, so it can be handed back. */
  const restoreTo = useRef<HTMLElement | null>(null);

  // ⌘K / Ctrl+K from anywhere. Registered once for the life of the app rather
  // than only while open, since this listener is what opens it.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        palette.toggle();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const { groups, flat } = useMemo(() => {
    const scored = commands
      .map((command) => ({ command, score: bestScore(query, command) }))
      .filter(
        (row): row is { command: Command; score: number } => row.score !== null,
      );

    // Grouped for scannability, but the groups themselves are ordered by their
    // best member — so the closest match to what you typed is always in the
    // first section, and the headings don't bury it.
    const byGroup = new Map<string, { command: Command; score: number }[]>();
    for (const row of scored) {
      const bucket = byGroup.get(row.command.group);
      if (bucket) bucket.push(row);
      else byGroup.set(row.command.group, [row]);
    }

    const ordered = [...byGroup.entries()]
      .map(([name, rows]) => ({
        name,
        rows: rows.sort((a, b) => b.score - a.score).map((row) => row.command),
        best: Math.max(...rows.map((row) => row.score)),
      }))
      .sort((a, b) => b.best - a.best);

    return { groups: ordered, flat: ordered.flatMap((group) => group.rows) };
  }, [commands, query]);

  // Clamp rather than reset: filtering down shouldn't throw away the selection
  // if it's still in range.
  useEffect(() => {
    setActive((current) => Math.min(current, Math.max(0, flat.length - 1)));
  }, [flat.length]);

  const close = useCallback(() => {
    palette.close();
    setQuery("");
    setActive(0);
  }, []);

  const runActive = useCallback(() => {
    const command = flat[active];
    if (!command) return;
    // A command may keep the palette open by returning false — the audio
    // toggles do, so you can start the music and keep browsing.
    if (command.run() !== false) close();
  }, [flat, active, close]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActive((current) => (flat.length ? (current + 1) % flat.length : 0));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActive((current) =>
          flat.length ? (current - 1 + flat.length) % flat.length : 0,
        );
        break;
      case "Home":
        event.preventDefault();
        setActive(0);
        break;
      case "End":
        event.preventDefault();
        setActive(Math.max(0, flat.length - 1));
        break;
      case "Enter":
        event.preventDefault();
        runActive();
        break;
      case "Escape":
        event.preventDefault();
        close();
        break;
    }
  };

  // Open/close side effects: focus in, focus back out, and stop the page behind
  // from scrolling under the overlay.
  useEffect(() => {
    if (!open) return;

    restoreTo.current = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    document.documentElement.dataset.paletteOpen = "true";

    return () => {
      delete document.documentElement.dataset.paletteOpen;
      // Guard against handing focus to a node that has since been unmounted.
      if (restoreTo.current?.isConnected) restoreTo.current.focus();
    };
  }, [open]);

  // Keep the highlighted row visible without scrolling the page: `nearest`
  // moves the list's own scroll container and nothing else.
  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector<HTMLElement>('[data-active="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  if (!open) return null;

  const activeId = flat[active] ? `palette-option-${flat[active].id}` : undefined;
  let index = -1;

  return (
    <div className="palette-layer">
      {/* Clicking away closes. Not a button, and aria-hidden, because Escape is
          the accessible route out — this is a convenience for pointers. */}
      <div className="palette__backdrop" onClick={close} aria-hidden="true" />

      <div
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label={t("palette.open")}
      >
        <input
          ref={inputRef}
          className="palette__input"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          placeholder={t("palette.placeholder")}
          aria-label={t("palette.placeholder")}
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={activeId}
          aria-autocomplete="list"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />

        <div className="palette__list" id="palette-list" role="listbox" ref={listRef}>
          {groups.length === 0 && (
            <p className="palette__empty">{t("palette.empty")}</p>
          )}

          {groups.map((group) => (
            <div className="palette__group" key={group.name}>
              {/* The heading is presentational: `role="group"` with a label would
                  make screen readers announce the section on every arrow press. */}
              <p className="palette__heading" aria-hidden="true">
                {group.name}
              </p>
              {group.rows.map((command) => {
                index += 1;
                const isActive = index === active;
                return (
                  <div
                    key={command.id}
                    id={`palette-option-${command.id}`}
                    role="option"
                    aria-selected={isActive}
                    data-active={isActive}
                    className="palette__option"
                    // Pointer selection mirrors keyboard selection instead of
                    // running on hover, so a stray mouse doesn't fire commands.
                    onMouseMove={() => setActive(flat.indexOf(command))}
                    onClick={() => {
                      setActive(flat.indexOf(command));
                      if (command.run() !== false) close();
                    }}
                  >
                    <span className="palette__label">{command.label}</span>
                    {command.detail && (
                      <span className="palette__detail">{command.detail}</span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <footer className="palette__footer" aria-hidden="true">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> {t("palette.hint.move")}
          </span>
          <span>
            <kbd>↵</kbd> {t("palette.hint.select")}
          </span>
          <span>
            <kbd>esc</kbd> {t("palette.hint.close")}
          </span>
        </footer>
      </div>
    </div>
  );
}
