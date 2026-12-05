import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { useI18n } from "@/i18n/context";
import { TOUCH } from "@/lib/device";
import { getFocus, subscribeFocus } from "@/scene/cameraFocus";

/** The buttons need the game code, so they load with it, not with the page. */
const GameButtons = lazy(() => import("./GameButtons").then((m) => ({ default: m.GameButtons })));

/**
 * Gaming mode on a phone or tablet: buttons to play without a keyboard, and a
 * hint to turn the screen sideways when it is upright. Android turns by itself
 * (scene/desk/landscape.ts), so the hint is mostly for iPhones and iPads.
 */
export function GamingTouch() {
  const focus = useSyncExternalStore(subscribeFocus, getFocus, () => null);
  const gaming = TOUCH && (focus?.id === "gaming" || focus?.id === "gamingFull");

  // CSS hides the nav while this is set: sideways, it covers the game's top bar.
  useEffect(() => {
    if (!gaming) return;
    document.documentElement.dataset.gamingTouch = "true";
    return () => {
      delete document.documentElement.dataset.gamingTouch;
    };
  }, [gaming]);

  if (!gaming) return null;

  return (
    <>
      <Suspense fallback={null}>
        <GameButtons />
      </Suspense>
      <RotateHint />
    </>
  );
}

/** Shown only when the screen is upright (CSS). "Play like this" hides it until gaming mode ends. */
function RotateHint() {
  const { t } = useI18n();
  const [skipped, setSkipped] = useState(false);
  if (skipped) return null;

  return (
    <div className="rotate-hint">
      <div className="rotate-hint__phone" aria-hidden="true" />
      <p className="rotate-hint__title">{t("game.rotate")}</p>
      <p className="rotate-hint__text">{t("game.rotateWhy")}</p>
      <button type="button" className="rotate-hint__skip" onClick={() => setSkipped(true)}>
        {t("game.rotateSkip")}
      </button>
    </div>
  );
}
