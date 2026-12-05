import { useState, useSyncExternalStore } from "react";
import { EGGS, HOME_EGGS, getFoundEggs, subscribeEggs } from "../lib/eggs";
import { useI18n } from "../i18n/context";
import { hasWebGL } from "../scene/quality";

/**
 * The easter egg card in the hero: how many clickable things you have found.
 * Hidden on phones (see CSS) and when there is no 3D scene to click.
 */
export function EggTracker() {
  const { t } = useI18n();
  const found = useSyncExternalStore(subscribeEggs, getFoundEggs, getFoundEggs);
  const [webgl] = useState(hasWebGL);

  if (!webgl) return null;

  const count = found.length;
  const total = EGGS.length;
  const homeDone = HOME_EGGS.every((id) => found.includes(id));
  const message =
    count === total
      ? t("eggs.done")
      : homeDone
        ? t("eggs.more")
            .replace("{h}", String(HOME_EGGS.length))
            .replace("{n}", String(total - count))
        : t("eggs.start");

  return (
    <div className={count === total ? "egg-card is-done" : "egg-card"}>
      <div className="egg-card__top">
        <span className="egg-card__spark" aria-hidden="true">
          ✦
        </span>
        <span className="egg-card__label">{t("eggs.label")}</span>
        <span className="egg-card__count">
          {count} / {total}
        </span>
      </div>
      <div
        className="egg-card__bar"
        role="progressbar"
        aria-label={t("eggs.label")}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={count}
      >
        {EGGS.map((id, i) => (
          <span key={id} className={i < count ? "is-found" : i === count ? "is-next" : undefined} />
        ))}
      </div>
      <p className="egg-card__text">{message}</p>
    </div>
  );
}
