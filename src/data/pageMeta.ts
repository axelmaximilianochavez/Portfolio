// Relative on purpose: vite.config.ts loads this file, before the @ alias exists.
import { pick, type Locale, type Localized } from "../i18n/messages.ts";
import { experience } from "./experience.ts";
import { projects } from "./projects.ts";

/**
 * Per-route title and description, in one place because TWO very different
 * consumers need the same answer:
 *
 *   1. components/DocumentMeta.tsx, at runtime, so the tab, the history entry and
 *      Google's rendered pass see the page you are actually on — in the reader's
 *      language.
 *   2. the prerender step in vite.config.ts, at build time, so the HTML served for
 *      /about already carries its own tags before any JavaScript runs. That is the
 *      only version a link scraper ever sees: Slack, LinkedIn and X do not run JS.
 *
 * Keeping one table for both is the point. The alternative — meta in the
 * components, meta again in the build script — drifts the first time one is
 * edited, and the half that drifts is the half nobody looks at.
 *
 * IMPORTANT: this module is imported by vite.config.ts, which runs in Node. It
 * must stay free of React, DOM access and anything Vite-specific.
 */

export type PageMeta = { title: Localized; description: Localized };

/**
 * Descriptions, not slogans. These are the ~155 characters under a search result
 * and the grey line in a Slack unfurl, so each one says what the page contains
 * rather than repeating the site's tagline three times.
 */
const STATIC_ROUTES: Record<string, PageMeta> = {
  "/": {
    title: {
      en: "Axel Chavez — Portfolio",
      es: "Axel Chavez — Portafolio",
      ja: "Axel Chavez — ポートフォリオ",
    },
    description: {
      en: "Full stack engineer in Tokyo. TypeScript from schema to shader — this desk included.",
      es: "Ingeniero full stack en Tokio. TypeScript del esquema al shader — este escritorio incluido.",
      ja: "東京在住のフルスタックエンジニア。スキーマからシェーダーまで TypeScript で。",
    },
  },
  "/about": {
    title: {
      en: "About — Axel Chavez",
      es: "Sobre mí — Axel Chavez",
      ja: "プロフィール — Axel Chavez",
    },
    description: {
      en: "Full stack engineer, mostly TypeScript, with a bias toward the visual layer: editors, tools and real-time work that has to stay responsive.",
      es: "Ingeniero full stack, sobre todo TypeScript, con inclinación por la capa visual: editores, herramientas y trabajo en tiempo real que debe seguir respondiendo.",
      ja: "主に TypeScript を使うフルスタックエンジニア。エディタ、ツール、応答性が求められるリアルタイム表現などビジュアル面が得意です。",
    },
  },
  "/contact": {
    title: {
      en: "Contact — Axel Chavez",
      es: "Contacto — Axel Chavez",
      ja: "お問い合わせ — Axel Chavez",
    },
    description: {
      en: "Open to full stack roles in Tokyo or remote. Email, or send a message from the site.",
      es: "Abierto a roles full stack en Tokio o en remoto. Escríbeme por correo o desde el sitio.",
      ja: "東京またはリモートのフルスタックのポジションを探しています。メールまたはサイトのフォームからご連絡ください。",
    },
  },
};

/**
 * Work pages build their own: the company name is not translated, and the summary
 * already exists in three languages on the position itself. Deriving them means a
 * new role needs no entry here and cannot be forgotten.
 */
function workMeta(slug: string): PageMeta | null {
  const post = experience.find((position) => position.slug === slug);
  if (!post) return null;

  /*
   * Company and name only — the job title is deliberately NOT in here.
   *
   * It was, until the real titles landed: "Senior Frontend / Full Stack
   * Developer, Woven by Toyota — Axel Chavez" is 69 characters, and Google cuts a
   * title around 60. The company is what gets recognised and clicked, so it
   * cannot be the part that gets truncated away. The role still reaches search
   * through the description, which has ~155 characters to play with.
   */
  const title = `${post.company} — Axel Chavez`;

  return {
    title: { en: title, es: title, ja: title },
    description: post.summary,
  };
}

/** Side projects: name as the title, the summary as the description. */
function projectMeta(slug: string): PageMeta | null {
  const project = projects.find((p) => p.slug === slug);
  if (!project) return null;

  const title = `${project.name} — Axel Chavez`;
  return {
    title: { en: title, es: title, ja: title },
    description: project.summary,
  };
}

/**
 * Drops a trailing slash: /about/ and /about are the same page. Netlify
 * serves prerendered pages at the slash form, so a direct visit to
 * /work/thecoo lands on /work/thecoo/.
 */
export function cleanPath(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

/** Null for anything unrecognised, which the caller should treat as the 404. */
export function metaForPath(pathname: string): PageMeta | null {
  const path = cleanPath(pathname);

  const staticMatch = STATIC_ROUTES[path];
  if (staticMatch) return staticMatch;

  const work = /^\/work\/([^/]+)$/.exec(path);
  if (work?.[1]) return workMeta(work[1]);

  const project = /^\/projects\/([^/]+)$/.exec(path);
  return project?.[1] ? projectMeta(project[1]) : null;
}

/** Resolved against a locale, for the DOM. */
export function resolveMeta(meta: PageMeta, locale: Locale) {
  return {
    title: pick(meta.title, locale),
    description: pick(meta.description, locale),
  };
}

/**
 * Every indexable path, for the sitemap and the prerender step.
 *
 * The 404 route is excluded by construction — it is the only route not listed
 * here, which is what you want: nothing links to it and it must not be indexed.
 */
export function indexablePaths(): string[] {
  return [
    ...Object.keys(STATIC_ROUTES),
    ...experience.map((position) => `/work/${position.slug}`),
    ...projects.map((project) => `/projects/${project.slug}`),
  ];
}

/**
 * The English strings, for build-time HTML.
 *
 * English on purpose, matching the reasoning already in index.html: a scraper gets
 * one shot and cannot be asked which language it wants, so one good English card
 * beats three that never get read.
 */
export function englishMeta(path: string) {
  const meta = metaForPath(path);
  if (!meta) throw new Error(`No metadata for ${path}`);
  return { title: meta.title.en, description: meta.description.en };
}
