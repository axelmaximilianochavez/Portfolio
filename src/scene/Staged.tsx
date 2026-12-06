import { Children, useEffect, useMemo, useState, type ReactNode } from "react";

/**
 * Mounts its children one at a time, each in its own browser task, then calls onDone.
 * Building the whole scene in one go blocks the page for a long time on slow phones;
 * small steps let the browser handle input in between.
 * Children added later (a route change) are staged the same way.
 */
export function Staged({ children, onDone }: { children: ReactNode; onDone: () => void }) {
  // Same element objects between steps, so parts already mounted don't re-render.
  const parts = useMemo(() => Children.toArray(children), [children]);
  const [count, setCount] = useState(1);
  const done = count >= parts.length;

  useEffect(() => {
    if (done) {
      onDone();
      return;
    }
    const id = setTimeout(() => setCount((n) => n + 1));
    return () => clearTimeout(id);
  }, [done, count, onDone]);

  return parts.slice(0, count);
}
