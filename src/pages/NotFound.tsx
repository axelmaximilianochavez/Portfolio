import { Link } from "react-router";
import { useI18n } from "../i18n/context";

export default function NotFound() {
  const { t } = useI18n();

  return (
    <article className="detail">
      <h1 className="detail__title">{t("notfound.title")}</h1>
      <p className="prose">{t("notfound.body")}</p>
      <Link to="/" className="link">
        {t("notfound.link")}
      </Link>
    </article>
  );
}
