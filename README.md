<h1 align="center">Axel Chavez · Portfolio</h1>

<p align="center">
  My portfolio site. Behind the page is a 3D desk at night: a developer typing, live code on the monitor, and a desk that changes with each job and project.
</p>

<p align="center">
  <a href="https://axel-chavez-portfolio.netlify.app"><strong>Open the live site →</strong></a>
</p>

<p align="center">
  <a href="https://axel-chavez-portfolio.netlify.app">
    <img src="public/og.jpg" width="800" alt="The 3D scene: a developer at a desk at night, with code on a wide monitor, a neon sign with the name Axel Chavez, a bookshelf and two snowboards on the wall">
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/three.js-R3F%209-000000?logo=threedotjs&logoColor=white" alt="three.js with React Three Fiber 9">
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite 8">
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white" alt="TypeScript 6">
  <img src="https://img.shields.io/badge/Netlify-deployed-00C7B7?logo=netlify&logoColor=white" alt="Deployed on Netlify">
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#tech-stack">Tech stack</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#deploy">Deploy</a> ·
  <a href="#project-structure">Project structure</a>
</p>

---

## Features

### The 3D scene

- **A desk at night.** Built in code with React Three Fiber: no 3D model files. The monitor and the desk lamp are the main lights.
- **The developer types.** The arms follow a joint chain, and the monitor shows code being typed live.
- **Changes with each page.** Every job and project has its own light colour, monitor screen and desk objects. For example, Landfall shows a travel route on the monitor, a model plane and a spinning globe.
- **Camera moves as you scroll**, from a wide shot of the room to a close view of the keyboard.
- **Hidden objects.** Some things on the desk can be clicked to bring the camera closer.

### Command palette

Press <kbd>⌘</kbd> <kbd>K</kbd> (or <kbd>Ctrl</kbd> <kbd>K</kbd>) to:

- go to any page, job or project
- look at an object on the desk
- play lofi music, give a thumbs up, or hear the keyboard
- switch language

### Sound with no audio files

The lofi music and the keyboard clicks are made in the browser with the Web Audio API. There are no audio files to download and no music licence to worry about.

### Three languages

English, Spanish and Japanese. The site uses your last choice, or else your browser's language.

### Fast and accessible

| What | How |
|---|---|
| Phones and slow GPUs | Three quality levels (`high`, `low`, `min`). Phones start on `low` |
| Idle | The frame rate drops when you are reading, not moving |
| Reduced motion | `prefers-reduced-motion` stops things moving on their own, but keeps the quality |
| No WebGL | A still image takes the scene's place; every page still works |
| Keyboard and screen readers | All text is normal HTML; the palette and the contact form manage focus |

### Search engines and sharing

- Each page gets its own title, description and link preview text, written into the HTML at build time.
- The build also writes `sitemap.xml` and adds it to `robots.txt`.
- Structured data (JSON-LD) tells search engines who the site is about.

### Contact form

Uses [Netlify Forms](https://docs.netlify.com/forms/setup/) with a hidden honeypot field against spam bots. No backend and no API key.

## Tech stack

| Area | Tools |
|---|---|
| UI | React 19, React Router, TypeScript 6 |
| 3D | three.js, [React Three Fiber](https://r3f.docs.pmnd.rs) 9, drei, postprocessing (bloom, tone mapping, vignette) |
| Audio | Web Audio API (synthesised, no files) |
| Styling | Plain CSS with custom properties |
| Build | Vite 8 with a small plugin that prerenders each page's `<head>` and writes the sitemap |
| Lint | oxlint |
| Hosting | Netlify (manual deploy), security headers and redirects from [`src/data/deployRules.ts`](src/data/deployRules.ts) |

## Getting started

### What you need

- [Node.js](https://nodejs.org) 22 (Vite 8 needs 20.19+ or 22.12+)
- [pnpm](https://pnpm.io)

### Run it

```bash
git clone https://github.com/axelmaximilianochavez/Portfolio.git
cd Portfolio
pnpm install
pnpm dev
```

Then open http://localhost:5173.

### Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Start the dev server |
| `pnpm typecheck` | Check types |
| `pnpm lint` | Run oxlint |
| `pnpm build` | Build to `dist/` |
| `pnpm build:deploy` | Build for the live site (sets the site URL) |
| `pnpm preview` | Serve the built `dist/` |

## Deploy

The site is deployed by hand to Netlify:

1. Build with the live URL:

   ```bash
   pnpm build:deploy
   ```

2. Drag the `dist/` folder onto the project's **Deploys** page in Netlify.

> [!IMPORTANT]
> Use `pnpm build:deploy`, not `pnpm build`. It sets the site URL that goes into the canonical links, the social cards and the sitemap.

> [!NOTE]
> A manual deploy only uploads `dist/`, so Netlify never reads `netlify.toml`. That's why the redirects and security headers (CSP, `X-Frame-Options` and others) are written into `dist/` as `_redirects` and `_headers` at build time. Change them in [`src/data/deployRules.ts`](src/data/deployRules.ts).

## Project structure

```text
Portfolio/
├── public/                   # Static files: icons, social card, project screenshots
├── src/
│   ├── App.tsx               # Routes: /, /work/:slug, /projects/:slug, /about, /contact
│   ├── pages/                # One component per page
│   ├── components/           # Nav, command palette, contact form, language switcher
│   ├── data/                 # Content: jobs, projects, skills, links, page meta, deploy rules
│   ├── i18n/                 # English, Spanish and Japanese text
│   ├── scene/                # The 3D scene
│   │   ├── Scene.tsx         # Canvas setup
│   │   ├── Experience.tsx    # Lights and everything inside the canvas
│   │   ├── Rig.tsx           # Camera: scroll dolly and focus on objects
│   │   ├── PostFX.tsx        # Bloom, tone mapping, vignette
│   │   ├── quality.ts        # Quality levels and reduced motion
│   │   ├── sceneConfig.ts    # What the scene shows on each page
│   │   └── desk/             # Every object: desk, developer, monitor, shelves, props,
│   │                         # screen textures, lofi engine, typing sound
│   └── styles/global.css
├── index.html                # Base HTML with JSON-LD and the Netlify form
├── vite.config.ts            # Vite config and the prerender plugin
└── netlify.toml              # Build settings, used only for git-based deploys
```

## License

© 2026 Axel Chavez. All rights reserved.

The source is public to read, not to reuse. You may not copy, change or publish this code or its design without written permission.

Company names and logos shown on the site, such as Fanicon, THECOO and Rakuten, belong to their owners.

---

<p align="center">
  <a href="https://axel-chavez-portfolio.netlify.app">Website</a> ·
  <a href="https://github.com/axelmaximilianochavez">GitHub</a> ·
  <a href="https://www.linkedin.com/in/axel-chavez">LinkedIn</a>
</p>
