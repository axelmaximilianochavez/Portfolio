import { useSyncExternalStore } from "react";
import { EGGS, getLatestFind, isHomeEgg, subscribeEggs } from "../lib/eggs";
import { useI18n } from "../i18n/context";

/**
 * A short message when an easter egg is found, on any page.
 *
 * Keyed by the find, so each one replays the CSS animation, which fades it in
 * and out again. No timers needed. Hidden on phones, like the hero card.
 */
export function EggToast() {
  const { t } = useI18n();
  const latest = useSyncExternalStore(subscribeEggs, getLatestFind, getLatestFind);

  return (
    <div className="egg-toast-region" role="status" aria-live="polite">
      {latest ? (
        <div key={latest.at} className={latest.count === EGGS.length ? "egg-toast is-done" : "egg-toast"}>
          <span className="egg-toast__spark" aria-hidden="true">
            ✦
          </span>
          <span className="egg-toast__title">{t("eggs.found")}</span>
          <span className="egg-toast__name">
            {isHomeEgg(latest.id) ? t(`egg.${latest.id}`) : t(`poi.${latest.id}`)}
          </span>
          <span className="egg-toast__count">
            {latest.count} / {EGGS.length}
          </span>
        </div>
      ) : null}
    </div>
  );
}
