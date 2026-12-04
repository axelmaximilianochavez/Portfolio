import type { PositionLink } from "../data/experience";
import { useI18n } from "../i18n/context";
import { pick } from "../i18n/messages";

/**
 * "See it" links on the detail pages (experience and projects).
 *
 * Above the prose, deliberately. Someone deciding whether to read the page
 * should not have to scroll past three paragraphs to find out the thing is
 * real and clickable.
 */
export function OutboundLinks({ links, accent }: { links: PositionLink[]; accent: string }) {
  const { t, locale } = useI18n();

  return (
    <div className="links">
      <h2 className="links__label">{t("detail.links")}</h2>
      {links.map((link) => (
        <a
          key={link.href}
          className="links__item"
          href={link.href}
          // New tab: these lead off the site, and a reader following one should
          // not lose the page they were reading. `noopener` is the important
          // half — without it the opened page gets a handle on this window.
          target="_blank"
          rel="noopener noreferrer"
          style={{ ["--accent" as string]: accent }}
        >
          <span className="links__name">{pick(link.label, locale)}</span>
          {/* The host, so the destination is visible before the click. */}
          <span className="links__host">{new URL(link.href).host}</span>
          <span className="links__arrow" aria-hidden="true">
            ↗
          </span>
          <span className="visually-hidden">{t("detail.newTab")}</span>
        </a>
      ))}
    </div>
  );
}
