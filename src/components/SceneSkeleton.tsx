import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/context";
import { hasWebGL } from "@/scene/quality";
import { useSceneStatus } from "@/store/scene";

/** The shapes of the desk outline. Placed in CSS (`.sk--<name>`). */
const PARTS = ["lamp", "monitor", "stand", "desk", "keyboard", "mouse", "shelf-top", "shelf-low", "tower"];

/** A little longer than the fade in CSS, then the skeleton leaves the page. */
const REMOVE_AFTER = 900;

/**
 * Stands in for the 3D desk while it downloads: a soft outline of the desk
 * with a shimmer, like a skeleton screen. Fades out when the scene's first
 * frame is drawn. Only decoration, so screen readers skip it.
 */
export function SceneSkeleton() {
  const { t } = useI18n();
  const shown = useSceneStatus((state) => state.shown);
  const [webgl] = useState(hasWebGL);
  const [removed, setRemoved] = useState(false);

  useEffect(() => {
    if (!shown) return;
    const id = setTimeout(() => setRemoved(true), REMOVE_AFTER);
    return () => clearTimeout(id);
  }, [shown]);

  // No WebGL means the still poster shows instead, right away.
  if (!webgl || removed) return null;

  return (
    <div className="scene-skeleton" data-done={shown} aria-hidden="true">
      <div className="scene-skeleton__inner">
        <div className="scene-skeleton__desk">
          {PARTS.map((part) => (
            <span key={part} className={`sk sk--${part}`} />
          ))}
        </div>
        <p className="scene-skeleton__label">
          <span className="scene-skeleton__spinner" />
          {t("scene.loading")}
        </p>
      </div>
    </div>
  );
}
