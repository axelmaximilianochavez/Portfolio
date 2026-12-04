import { Link } from "react-router";
import { Flag } from "../components/Flag";
import { EggTracker } from "../components/EggTracker";
import { CONTACT_EMAIL, experience } from "../data/experience";
import { projects } from "../data/projects";
import { useI18n } from "../i18n/context";
import { pick } from "../i18n/messages";

export default function Home() {
  const { t, locale } = useI18n();

  return (
    <>
      <section className="hero">
        <EggTracker />
        <h1 className="hero__title">
          <span>{t("hero.title")}</span>
        </h1>
        <p className="hero__subtitle">{t("hero.subtitle")}</p>
        <span className="hint">{t("hero.hint")}</span>
      </section>

      {/*
       * Transparent run between the hero and the list.
       *
       * The hero fades out across this stretch, and nothing has a background, so
       * the camera's dolly plays out over a completely unobstructed scene. Before
       * this, the solid panel began covering the desk almost immediately after
       * the first scroll.
       */}
      <div className="reveal" aria-hidden="true" />

      {/*
       * The veil that buys the panels their legibility.
       *
       * Fixed and full-viewport, fading in with scroll: instead of each panel
       * carrying its own left-opaque scrim — which is what forced the content to
       * stop at 62% of the width — the whole SCENE dims once the dolly is done.
       * The desk stays visible through it, so the rows below can run edge to edge
       * with no vertical gradient boundary to stay inside of.
       *
       * Lives here rather than in App.tsx because the detail routes have their own
       * scrim and would be dimmed twice.
       */}
      <div className="scene-veil" aria-hidden="true" />

      <section className="panel" id="experience">
        <h2 className="panel__heading">{t("home.experience")}</h2>
        <ul className="exp-list">
          {experience.map((post) => (
            <li key={post.slug}>
              <Link
                to={`/work/${post.slug}`}
                className="exp-list__item"
                style={{ ["--accent" as string]: post.accent }}
              >
                <span className="exp-list__company">
                  {post.company}
                  {post.current ? (
                    <span className="exp-list__now">{t("exp.current")}</span>
                  ) : null}
                </span>
                <span className="exp-list__summary">
                  {post.title ?? pick(post.summary, locale)}
                </span>
                <span className="exp-list__where">
                  <Flag country={post.country.en} />
                  {pick(post.city, locale)}
                  {t("exp.separator")}
                  {pick(post.country, locale)}
                  {post.period ? ` · ${post.period}` : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel" id="projects">
        <h2 className="panel__heading">{t("home.projects")}</h2>
        <p className="prose panel__intro">{t("home.projectsIntro")}</p>
        <ul className="exp-list exp-list--projects">
          {projects.map((project) => (
            <li key={project.slug}>
              <Link
                to={`/projects/${project.slug}`}
                className="exp-list__item"
                style={{ ["--accent" as string]: project.accent }}
              >
                <span className="exp-list__company">{project.name}</span>
                <span className="exp-list__summary">{pick(project.tagline, locale)}</span>
                <span className="exp-list__where">{pick(project.kind, locale)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2 className="panel__heading">{t("home.elsewhere")}</h2>
        <p className="prose">{t("home.blurb")}</p>
        <p className="prose">
          <a className="link" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
        </p>
      </section>
    </>
  );
}
