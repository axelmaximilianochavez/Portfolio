import { Link, useParams } from "react-router";
import { Flag } from "../components/Flag";
import { findPosition } from "../data/experience";
import { useI18n } from "../i18n/context";
import { pick } from "../i18n/messages";
import NotFound from "./NotFound";

/**
 * Detail page for one position. Route stays `/work/:slug` — the nav calls this
 * section "Work" and `/work/rakuten` reads naturally.
 */
export default function Work() {
  const { slug } = useParams();
  const { t, locale } = useI18n();
  const post = findPosition(slug);

  if (!post) return <NotFound />;

  return (
    <article className="detail">
      <Link to="/" className="detail__back">
        ← {t("detail.back")}
      </Link>

      <h1 className="detail__title">{post.company}</h1>

      <dl className="meta">
        <div>
          <dt>{t("detail.location")}</dt>
          <dd>
            <Flag country={post.country.en} />
            {pick(post.city, locale)}
            {t("exp.separator")}
            {pick(post.country, locale)}
          </dd>
        </div>
        {/* Rendered only once the real data is in — see the note in
            data/experience.ts. */}
        {post.period ? (
          <div>
            <dt>{t("detail.period")}</dt>
            <dd>{post.period}</dd>
          </div>
        ) : null}
        {post.title ? (
          <div>
            <dt>{t("detail.role")}</dt>
            <dd>{post.title}</dd>
          </div>
        ) : null}
        {post.stack ? (
          <div>
            <dt>{t("detail.stack")}</dt>
            <dd>{post.stack.join(", ")}</dd>
          </div>
        ) : null}
      </dl>

      {/*
       * Above the prose, deliberately. Someone deciding whether to read the page
       * should not have to scroll past three paragraphs to find out the thing is
       * real and clickable.
       */}
      {post.links ? (
        <div className="links">
          <h2 className="links__label">{t("detail.links")}</h2>
          {post.links.map((link) => (
            <a
              key={link.href}
              className="links__item"
              href={link.href}
              // New tab: these lead off the site, and a reader following one should
              // not lose the page they were reading. `noopener` is the important
              // half — without it the opened page gets a handle on this window.
              target="_blank"
              rel="noopener noreferrer"
              style={{ ["--accent" as string]: post.accent }}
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
      ) : null}

      {post.body.map((paragraph, i) => (
        <p key={i} className="prose">
          {pick(paragraph, locale)}
        </p>
      ))}

      {/* Absent on most roles by design — see the note on `CaseStudy`. */}
      {post.caseStudy ? (
        <section className="case">
          <div className="case__block">
            <h2 className="case__label">{t("case.context")}</h2>
            <p className="prose">{pick(post.caseStudy.context, locale)}</p>
          </div>

          <div className="case__block">
            <h2 className="case__label">{t("case.role")}</h2>
            <p className="prose">{pick(post.caseStudy.role, locale)}</p>
          </div>

          <div className="case__block">
            <h2 className="case__label">{t("case.constraints")}</h2>
            <ul className="case__list">
              {post.caseStudy.constraints.map((constraint, i) => (
                <li key={i}>{pick(constraint, locale)}</li>
              ))}
            </ul>
          </div>

          {/* The whole block disappears when there are no decisions to show, label
              included — an empty "Decisions" heading reads as unfinished, which is
              worse than not raising the subject. */}
          {post.caseStudy.decisions?.length ? (
            <div className="case__block">
              <h2 className="case__label">{t("case.decisions")}</h2>
              {post.caseStudy.decisions.map((decision, i) => (
                /* The accent bar is set from the position's own colour, the same
                   one the home list and the scene use on this route. */
                <div
                  key={i}
                  className="decision"
                  style={{ ["--accent" as string]: post.accent }}
                >
                  <p className="decision__line">
                    <span className="decision__tag">{t("case.chose")}</span>
                    {pick(decision.chose, locale)}
                  </p>
                  <p className="decision__line decision__line--rejected">
                    <span className="decision__tag">{t("case.rejected")}</span>
                    {pick(decision.rejected, locale)}
                  </p>
                </div>
              ))}
            </div>
          ) : null}

          <div className="case__block">
            <h2 className="case__label">{t("case.outcome")}</h2>
            {post.caseStudy.outcome.map((paragraph, i) => (
              <p key={i} className="prose prose--outcome">
                {pick(paragraph, locale)}
              </p>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
