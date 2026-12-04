import { useSyncExternalStore } from "react";

/**
 * Open/closed state for the command palette, held outside React.
 *
 * A module store rather than state in `App`, because two unrelated places open
 * the palette — the ⌘K key listener and the nav button — and threading a setter
 * from App down through Nav would make the nav's props about the palette.
 */
let open = false;
const listeners = new Set<() => void>();

function set(next: boolean) {
  if (open === next) return;
  open = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const palette = {
  open: () => set(true),
  close: () => set(false),
  toggle: () => set(!open),
};

export function usePaletteOpen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => open,
    // Server snapshot: never open on first paint, so the markup matches.
    () => false,
  );
}
