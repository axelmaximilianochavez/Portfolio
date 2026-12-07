// Relative on purpose: vite.config.ts loads this file, before the @ alias exists.
import { CONTACT_EMAIL, experience } from "./experience.ts";
import { profiles, SOURCE_URL } from "./links.ts";
import { englishMeta, indexablePaths } from "./pageMeta.ts";
import { projects } from "./projects.ts";

/**
 * Files for AI agents, written into the build next to sitemap.xml:
 *
 *   /llms.txt                           Markdown summary of the site (llmstxt.org)
 *   /.well-known/ard.json               catalog of agent resources (ARD spec)
 *   /.well-known/ai-catalog.json        the same catalog at its old name
 *   /skills/about-axel-chavez/SKILL.md  the one resource in that catalog
 *
 * Built from the same data as the pages, so they can't drift. Before these
 * existed, the catch-all in _redirects answered those paths with index.html,
 * and Lighthouse's agentic checks failed on HTML where they wanted Markdown
 * or JSON.
 *
 * Node only, like pageMeta.ts.
 */

export const LLMS_PATH = "/llms.txt";
export const ARD_PATH = "/.well-known/ard.json";
/**
 * The catalog's old name. New tools read ard.json first and stop there, but
 * some Lighthouse versions only check this one.
 */
export const AI_CATALOG_PATH = "/.well-known/ai-catalog.json";
export const SKILL_PATH = "/skills/about-axel-chavez/SKILL.md";

/**
 * Where a public path's file goes in the build. Netlify Drop leaves out
 * folders whose name starts with a dot, so /.well-known/ files are written to
 * /well-known/ and a rule in _redirects serves them at the real path.
 */
export function buildFileFor(path: string): string {
  return path.replace(/^\/\.well-known\//, "/well-known/");
}

/** Public paths that need that rule. */
export const WELL_KNOWN_PATHS = [ARD_PATH, AI_CATALOG_PATH];

/** "About | Axel Chavez" -> "About". */
function pageName(path: string) {
  return path === "/" ? "Home" : englishMeta(path).title.replace(/\s*\|\s*Axel Chavez$/, "");
}

export function llmsTxt(site: string): string {
  const mainPages = indexablePaths().filter((path) => !/^\/(work|projects)\//.test(path));

  return [
    "# Axel Chavez",
    "",
    `> ${englishMeta("/").description}`,
    "",
    "Portfolio of Axel Chavez. The site is a 3D desk scene, with a page for each role " +
      "and side project. Those pages need JavaScript to show their full text, so the " +
      "summaries below are the quickest way to read them.",
    "",
    "## Pages",
    "",
    ...mainPages.map((path) => `- [${pageName(path)}](${site}${path}): ${englishMeta(path).description}`),
    "",
    "## Work",
    "",
    ...experience.map((position) => {
      const role = [position.title, position.period].filter(Boolean).join(", ");
      return `- [${position.company}](${site}/work/${position.slug}): ${role}. ${position.summary.en}`;
    }),
    "",
    "## Side projects",
    "",
    ...projects.map((project) => `- [${project.name}](${site}/projects/${project.slug}): ${project.summary.en}`),
    "",
    "## Contact",
    "",
    `- [Email](mailto:${CONTACT_EMAIL})`,
    ...profiles.map((profile) => `- [${profile.label}](${profile.href})`),
    `- [Source code of this site](${SOURCE_URL})`,
    "",
  ].join("\n");
}

/** One entry: a small agent skill that answers questions about Axel. */
function catalogEntries(site: string) {
  return [
    {
      // urn:air:<publisher domain>:<name>. The domain must be this site's.
      identifier: `urn:air:${new URL(site).hostname}:about-axel-chavez`,
      displayName: "About Axel Chavez",
      type: "application/agent-skills+md",
      url: `${site}${SKILL_PATH}`,
      description:
        "Answers questions about Axel Chavez, a full stack engineer in Tokyo: his work, side projects and how to reach him.",
      representativeQueries: [
        "Who is Axel Chavez?",
        "What has Axel Chavez worked on?",
        "Is Axel Chavez open to new roles?",
        "How can I contact Axel Chavez?",
      ],
    },
  ];
}

const toJson = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** ARD needs only the entries. */
export function ardJson(site: string): string {
  return toJson({ entries: catalogEntries(site) });
}

/** The old format also needs its version, and it must be "1.0". */
export function aiCatalogJson(site: string): string {
  return toJson({ specVersion: "1.0", entries: catalogEntries(site) });
}

export function skillMd(site: string): string {
  return [
    "---",
    "name: about-axel-chavez",
    // No colons in here: YAML would read them as a new key.
    "description: Answer questions about Axel Chavez, a full stack engineer in Tokyo, " +
      "including his roles, side projects and how to contact him. Use when someone asks " +
      "about Axel Chavez or his portfolio.",
    "---",
    "",
    "# About Axel Chavez",
    "",
    `1. Read ${site}${LLMS_PATH}. It has a short summary of every role and side project, with links.`,
    "2. For more detail on one role or project, open its link. Those pages need JavaScript to show their full text.",
    "3. To reach Axel, use the email or the contact page listed there. Don't guess other contact details.",
    "",
  ].join("\n");
}
