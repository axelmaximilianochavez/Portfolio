import { Link, NavLink } from "react-router";
import { useI18n } from "@/i18n/context";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { PaletteButton } from "./PaletteButton";

export function Nav() {
  const { t } = useI18n();

  return (
    <header className="nav">
      <Link to="/" className="nav__wordmark">
        Axel Chavez
      </Link>
      <nav className="nav__links">
        <NavLink to="/" end>
          {t("nav.work")}
        </NavLink>
        <NavLink to="/about">{t("nav.about")}</NavLink>
        <NavLink to="/contact">{t("nav.contact")}</NavLink>
      </nav>
      {/* Not links, so outside <nav>. On phones this drops to a second row. */}
      <div className="nav__tools">
        <LanguageSwitcher />
        <PaletteButton />
      </div>
    </header>
  );
}
