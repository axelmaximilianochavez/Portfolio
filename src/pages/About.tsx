import { MODEL_LICENSE } from "@/data/links";
import { skills } from "@/data/skills";
import { useI18n } from "@/i18n/context";

export default function About() {
  const { t } = useI18n();

  return (
    <article className="detail">
      <h1 className="detail__title">{t("about.title")}</h1>

      <p className="prose">{t("about.p1")}</p>
      <p className="prose">{t("about.p2")}</p>
      <p className="prose">{t("about.security")}</p>
      <p className="prose">{t("about.p3")}</p>

      {/*
       * The skills list sits below the prose, not above it.
       *
       * A wall of forty technology names is the fastest thing on the page to skim
       * and the least informative — put it first and it becomes the whole page.
       * Below the paragraphs it does its real job: confirming what the prose just
       * claimed, for the reader who came looking for a specific keyword.
       */}
      <section className="skills">
        <h2 className="skills__heading">{t("about.skills")}</h2>
        <dl className="skills__list">
          {skills.map((group) => (
            <div key={group.label} className="skills__group">
              <dt className="skills__label">{t(group.label)}</dt>
              {/* One `dd` per item rather than a comma-joined string: it makes each
                  entry a real element for a screen reader to step through, and lets
                  the row wrap on the gaps instead of mid-name. */}
              {group.items.map((item) => (
                <dd key={item} className="skills__item">
                  {item}
                </dd>
              ))}
            </div>
          ))}
        </dl>
      </section>

      {/* How the site is made. Also holds the credit the free Meshy license asks for. */}
      <section className="colophon">
        <h2 className="colophon__heading">{t("about.site")}</h2>
        <p className="prose">{t("about.site.built")}</p>
        <p className="prose">{t("about.site.sound")}</p>
        <p className="prose">
          {t("about.site.model")}{" "}
          <a className="link" href={MODEL_LICENSE} target="_blank" rel="noopener noreferrer">
            {"CC\u00a0BY\u00a04.0"}<span className="visually-hidden">{t("detail.newTab")}</span>
          </a>
        </p>
      </section>
    </article>
  );
}
