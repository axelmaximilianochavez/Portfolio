import { useEffect, useState } from "react";
import { useProgress } from "@react-three/drei";

/**
 * DOM loading screen. `useProgress` reads three's global LoadingManager, so
 * this works outside the Canvas — no <Html> portal needed.
 */
export function Loader() {
  const { progress, active } = useProgress();
  const [hidden, setHidden] = useState(false);

  // Keep the node mounted through the fade-out, then drop it.
  useEffect(() => {
    if (active) return;
    const id = setTimeout(() => setHidden(true), 700);
    return () => clearTimeout(id);
  }, [active]);

  if (hidden) return null;

  return (
    <div className="loader" data-done={!active}>
      <div className="loader__bar">
        <div
          className="loader__fill"
          style={{ transform: `scaleX(${progress / 100})` }}
        />
      </div>
      <p className="loader__label">{Math.round(progress)}%</p>
    </div>
  );
}
