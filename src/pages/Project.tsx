import { Link, useParams } from "react-router";
import { OutboundLinks } from "../components/OutboundLinks";
import { findProject } from "../data/projects";
import { useI18n } from "../i18n/context";
import { pick } from "../i18n/messages";
import NotFound from "./NotFound";

/** Detail page for one side project. Same layout as the experience pages. */
export default function Project() {
  const { slug } = useParams();
  const { t, locale } = useI18n();
  const project = findProject(slug);

  if (!project) return <NotFound />;

  return (
    <article className="detail">
      <Link to="/#projects" className="detail__back">
        ← {t("home.projects")}
      </Link>

      <h1 className="detail__title">{project.name}</h1>
      <p className="prose project__tagline">{pick(project.tagline, locale)}</p>

      <dl className="meta">
        <div>
          <dt>{t("project.kind")}</dt>
          <dd>{pick(project.kind, locale)}</dd>
        </div>
        <div>
          <dt>{t("project.status")}</dt>
          <dd>{pick(project.status, locale)}</dd>
        </div>
        <div>
          <dt>{t("detail.stack")}</dt>
          <dd>{project.stack.join(", ")}</dd>
        </div>
      </dl>

      {project.links ? <OutboundLinks links={project.links} accent={project.accent} /> : null}

      {project.body.map((paragraph, i) => (
        <p key={i} className="prose">
          {pick(paragraph, locale)}
        </p>
      ))}

      {project.shots?.length ? (
        <section className="shots">
          <h2 className="case__label">{t("project.shots")}</h2>
          {project.shots.map((shot) => (
            // Opens the full-size image; the page itself shows it scaled down.
            <a key={shot.src} className="shots__item" href={shot.src} target="_blank" rel="noopener">
              <img
                src={shot.src}
                alt={pick(shot.alt, locale)}
                width={shot.width}
                height={shot.height}
                loading="lazy"
                decoding="async"
              />
            </a>
          ))}
        </section>
      ) : null}
    </article>
  );
}
