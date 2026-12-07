import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, URL } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import {
  AI_CATALOG_PATH,
  aiCatalogJson,
  ARD_PATH,
  ardJson,
  buildFileFor,
  LLMS_PATH,
  llmsTxt,
  SKILL_PATH,
  skillMd,
} from "./src/data/agentFiles.ts";
import { HEADERS, REDIRECTS } from "./src/data/deployRules.ts";
import { englishMeta, indexablePaths } from "./src/data/pageMeta.ts";

const LOCAL_ORIGIN = "http://localhost:5173";

/** The deploy's own origin. Netlify exports both; see the note on `siteUrl`. */
function origin() {
  return (
    process.env.DEPLOY_PRIME_URL ??
    process.env.URL ??
    LOCAL_ORIGIN
  ).replace(/\/$/, "");
}

/**
 * Substitutes `__SITE_URL__` in index.html with the deploy's own origin.
 *
 * Open Graph requires ABSOLUTE urls — a relative og:image is ignored by most
 * scrapers — so the document has to know where it lives. Hardcoding the domain
 * would then be wrong on every deploy preview, and stale the day the domain
 * changes. Netlify exports both values at build time: DEPLOY_PRIME_URL is the
 * URL of this particular deploy (branch and preview builds included), URL is the
 * production site. Preferring the former means preview builds get preview cards.
 *
 * A plain token rather than Vite's `%VITE_*%` HTML env replacement, because the
 * variables Netlify sets are named URL and DEPLOY_PRIME_URL — they do not carry
 * the VITE_ prefix that mechanism requires, and renaming them in CI would just
 * be another thing to forget.
 */
function siteUrl(): Plugin {
  return {
    name: "site-url",
    transformIndexHtml: (html) => html.replaceAll("__SITE_URL__", origin()),
  };
}

/**
 * Rewrites one tag's value in an HTML string, and THROWS if it didn't match.
 *
 * The throw is the useful part. These are regexes against hand-written HTML, so
 * the failure mode without it is silent: someone reformats index.html, the pattern
 * stops matching, and every prerendered page quietly ships the homepage's title
 * for as long as it takes for a person to notice a wrong Slack preview. Failing
 * the build is a far cheaper way to find out.
 */
function replaceTag(html: string, pattern: RegExp, replacement: string, what: string) {
  if (!pattern.test(html)) {
    throw new Error(
      `prerender: no match for ${what} in index.html — the tag was renamed, ` +
        `reformatted or removed, and this plugin needs updating to match.`,
    );
  }
  return html.replace(pattern, replacement);
}

/**
 * Prerenders the `<head>` of every route, and writes sitemap.xml and the files
 * for AI agents (llms.txt and friends).
 *
 * NOT a full prerender: no React is executed and no markup is generated. The body
 * stays the empty `#root` div and the app boots normally. The only thing baked in
 * per route is metadata — which is precisely the part that has to exist before any
 * JavaScript runs, because link scrapers (Slack, LinkedIn, X) and the first pass
 * of a search crawler read the HTML as served and nothing more.
 *
 * Without this, /about and /work/rakuten are served the homepage's document by the
 * SPA fallback in netlify.toml, so every shared link unfurls with the same title,
 * the same description and a canonical URL pointing at `/`. That last one is the
 * expensive part: a canonical tag on every page naming the homepage tells Google
 * to index the homepage and drop the rest.
 *
 * Netlify matches static files before applying its redirects (see netlify.toml),
 * so dist/about/index.html wins for /about and the fallback only catches what
 * genuinely doesn't exist.
 */
function prerenderRoutes(): Plugin {
  return {
    name: "prerender-routes",
    apply: "build",
    // `writeBundle` rather than `closeBundle`: index.html is on disk by now, and
    // Vite hasn't finished up in a way that would clobber what this writes.
    async writeBundle(options) {
      const outDir = options.dir ?? "dist";
      const site = origin();
      const template = await readFile(join(outDir, "index.html"), "utf8");
      const paths = indexablePaths();

      for (const path of paths) {
        const { title, description } = englishMeta(path);
        const url = `${site}${path}`;
        let html = template;

        html = replaceTag(html, /<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`, "<title>");
        html = replaceTag(
          html,
          /(<meta\s+name="description"\s+content=")[^"]*(")/,
          `$1${escapeHtml(description)}$2`,
          'meta[name="description"]',
        );
        html = replaceTag(
          html,
          /(<link\s+rel="canonical"\s+href=")[^"]*(")/,
          `$1${url}$2`,
          "link[rel=canonical]",
        );
        html = replaceTag(
          html,
          /(<meta\s+property="og:url"\s+content=")[^"]*(")/,
          `$1${url}$2`,
          "og:url",
        );
        html = replaceTag(
          html,
          /(<meta\s+property="og:title"\s+content=")[^"]*(")/,
          `$1${escapeHtml(title)}$2`,
          "og:title",
        );
        html = replaceTag(
          html,
          /(<meta\s+name="twitter:title"\s+content=")[^"]*(")/,
          `$1${escapeHtml(title)}$2`,
          "twitter:title",
        );

        // og:description and twitter:description are multi-line in index.html, so
        // they need the `s` flag and a looser body match than the others.
        html = replaceTag(
          html,
          /(<meta\s+property="og:description"\s+content=")[^"]*(")/s,
          `$1${escapeHtml(description)}$2`,
          "og:description",
        );
        html = replaceTag(
          html,
          /(<meta\s+name="twitter:description"\s+content=")[^"]*(")/s,
          `$1${escapeHtml(description)}$2`,
          "twitter:description",
        );

        /*
         * /about → dist/about/index.html, which Netlify serves for the
         * extensionless request. A flat dist/about.html would need its own
         * redirect rule.
         *
         * "/" lands back on dist/index.html, overwriting the file this loop read
         * its template from. That is intentional: it means the homepage's own tags
         * come from pageMeta.ts like every other route, rather than the hand-written
         * values in index.html silently disagreeing with the table.
         */
        const file =
          path === "/" ? join(outDir, "index.html") : join(outDir, path.slice(1), "index.html");
        await mkdir(dirname(file), { recursive: true });
        await writeFile(file, html);
      }

      const sitemap = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...paths.map((path) => `  <url><loc>${site}${path === "/" ? "/" : path}</loc></url>`),
        "</urlset>",
        "",
      ].join("\n");
      await writeFile(join(outDir, "sitemap.xml"), sitemap);

      // robots.txt ships from public/ and can't know the origin, so the pointer is
      // appended here instead of hardcoding a domain that changes per deploy.
      const robotsPath = join(outDir, "robots.txt");
      const robots = await readFile(robotsPath, "utf8");
      if (!robots.includes("Sitemap:")) {
        await writeFile(robotsPath, `${robots.trimEnd()}\n\nSitemap: ${site}/sitemap.xml\n`);
      }

      // Files for AI agents. See src/data/agentFiles.ts.
      for (const [path, body] of [
        [LLMS_PATH, llmsTxt(site)],
        [ARD_PATH, ardJson(site)],
        [AI_CATALOG_PATH, aiCatalogJson(site)],
        [SKILL_PATH, skillMd(site)],
      ]) {
        const file = join(outDir, buildFileFor(path).slice(1));
        await mkdir(dirname(file), { recursive: true });
        await writeFile(file, body);
      }

      // Redirects and headers travel INSIDE the publish directory, so a manual
      // drag-and-drop deploy keeps them. See src/data/deployRules.ts.
      await writeFile(join(outDir, "_redirects"), REDIRECTS);
      await writeFile(join(outDir, "_headers"), HEADERS);

      this.info(`prerendered ${paths.length} route(s) + sitemap.xml + agent files + _redirects + _headers`);

      /*
       * The loud one.
       *
       * Netlify sets URL and DEPLOY_PRIME_URL during ITS builds. A build run on a
       * laptop has neither, so every canonical tag, every og:url and every sitemap
       * entry above was just written as http://localhost:5173 — and a canonical
       * pointing at localhost tells Google to index nothing. It is invisible in the
       * browser and fatal in search, which is exactly the kind of mistake that needs
       * to shout at build time rather than be discovered a month later.
       */
      if (site === LOCAL_ORIGIN) {
        this.warn(
          `\n\n  ⚠️  Built with origin ${LOCAL_ORIGIN} — canonical URLs, og:url and\n` +
            `      sitemap.xml all point at localhost. Fine for local checking, WRONG\n` +
            `      to upload anywhere. For a manual deploy run:\n\n` +
            `        pnpm build:deploy\n\n` +
            `      or set the origin yourself:  URL=https://your-domain pnpm build\n`,
        );
      }
    },
  };
}

/** Attribute-safe. Company names are unlikely to contain these, but titles are
    concatenated from data and this costs nothing. */
function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), siteUrl(), prerenderRoutes()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    // three alone is ~725 kB raw / ~185 kB gzipped. That's the floor for a
    // WebGL site, so don't warn about it on every build.
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        // three is large and changes rarely — keep it in its own chunk so app
        // edits don't bust its cache entry.
        codeSplitting: {
          groups: [{ name: "three", test: /[\\/]node_modules[\\/]three[\\/]/ }],
        },
      },
    },
  },
});
