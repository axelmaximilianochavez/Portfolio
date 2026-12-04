import { useI18n } from "../i18n/context";

/**
 * Shown in place of the canvas when WebGL isn't available.
 *
 * The same still frame the social card uses — one asset, two jobs. The page is
 * otherwise fully functional without it: every route, all the text, the language
 * switcher and the experience list are plain DOM, so losing WebGL costs the
 * atmosphere and nothing else. That's the reason this is a poster rather than an
 * apology.
 *
 * `role="img"` with a label, since a background-image is invisible to assistive
 * technology and this one carries the only content in the element.
 */
export function ScenePoster() {
  const { t } = useI18n();

  return <div className="scene scene--poster" role="img" aria-label={t("poster.alt")} />;
}
