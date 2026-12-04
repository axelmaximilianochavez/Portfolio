import { SOURCE_URL } from "../data/links";
import { useI18n } from "../i18n/context";

/** Small line under every page, with a link to this site's code. */
export function SiteFooter() {
  const { t } = useI18n();

  return (
    <footer className="site-footer">
      <span>
        © {new Date().getFullYear()} Axel Chavez
        <span className="site-footer__sep" aria-hidden="true">·</span>
        {t("footer.built")}
      </span>
      {/* Hidden on phones, where the link moves to its own line. */}
      <span className="site-footer__sep site-footer__sep--wide" aria-hidden="true">·</span>
      <a className="link" href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
        {t("footer.source")} <span aria-hidden="true">↗</span>
        <span className="visually-hidden">{t("detail.newTab")}</span>
      </a>
    </footer>
  );
}
