import { useEffect } from "react";
import { useLocation } from "react-router";
import { cleanPath, metaForPath, resolveMeta } from "../data/pageMeta";
import { useI18n } from "../i18n/context";
import { messages } from "../i18n/messages";

/**
 * Keeps the document's metadata in step with the route AND the locale.
 *
 * Renders nothing — it exists to own a side effect that has no natural home in
 * any one page. It used to live in I18nProvider, which could only ever know the
 * locale: every route got the site-level title, and a language switch on
 * /work/rakuten would have overwritten a per-route title with the homepage one.
 * Both inputs have to be handled by the same effect or they fight.
 *
 * What this buys, precisely: correct browser tabs and history entries, and the
 * right title for Google, which does execute JavaScript. It does NOT fix link
 * previews — Slack, LinkedIn and X read the HTML as served and never run this
 * code. That is what the prerender step in vite.config.ts is for.
 */
export function DocumentMeta() {
  const { pathname } = useLocation();
  const { locale } = useI18n();

  useEffect(() => {
    const match = metaForPath(pathname);

    // An unknown path is the 404 route. It still needs a sane title, and it must
    // not inherit whatever the previously visited page set.
    const { title, description } = match
      ? resolveMeta(match, locale)
      : {
          title: `${messages[locale]["notfound.title"]} — Axel Chavez`,
          description: messages[locale]["notfound.body"],
        };

    document.title = title;
    setMeta('meta[name="description"]', "content", description);

    /*
     * og:* is updated too, even though the scrapers that consume it never get
     * here. Two things do read the live DOM: the browser's own share sheet on
     * mobile, and anything pasting from a rendered page. Keeping them in sync
     * costs two lines and stops the tags contradicting the title.
     */
    setMeta('meta[property="og:title"]', "content", title);
    setMeta('meta[property="og:description"]', "content", description);

    // Canonical must track the route, or every page claims to be the homepage —
    // which is an instruction to Google to index only the homepage.
    const url = `${window.location.origin}${cleanPath(pathname)}`;
    setMeta('link[rel="canonical"]', "href", url);
    setMeta('meta[property="og:url"]', "content", url);
  }, [pathname, locale]);

  return null;
}

/** No-op when the tag is absent, so a trimmed index.html can't crash the app. */
function setMeta(selector: string, attribute: string, value: string) {
  document.querySelector(selector)?.setAttribute(attribute, value);
}
