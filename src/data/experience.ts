import type { Localized } from "../i18n/messages.ts";

export type Position = {
  slug: string;
  company: string;
  /**
   * Written city-first ("Tokyo, Japan"), the conventional order.
   *
   * Place names are localized too — a Spanish reader expects "Tokio, Japón", not
   * the English spelling. `country.en` stays the canonical key for the flag
   * lookup, so the SVG doesn't have to be found under three different names.
   */
  city: Localized;
  country: Localized;
  /** Marks the present role. */
  current?: boolean;
  /** Drives the scene's rim light and the on-screen dashboard on this route. */
  accent: string;
  /**
   * One line for the list on the home page.
   *
   * `Localized` rather than a plain string: `en` is required and the other
   * languages are optional, so untranslated content falls back to English instead
   * of rendering blank. Summaries are translated into all three because they are
   * what search and link previews show; the long-form bodies and case studies are
   * English-only and fall back, which is a deliberate cost/benefit rather than an
   * oversight.
   */
  summary: Localized;
  /** Paragraphs for the detail page. */
  body: Localized[];

  /**
   * Unset until you supply real data. All three render automatically once
   * filled in, so it's a data edit with no component changes.
   */
  title?: string;
  period?: string;
  stack?: string[];

  /**
   * The long form. Optional, and meant to stay that way — see `CaseStudy`.
   */
  caseStudy?: CaseStudy;

  /**
   * Public things a reader can click: the product, the company, a repo.
   *
   * Worth more than any paragraph on the page. Most of a portfolio asks to be
   * believed; a working link asks to be checked. Rendered high up, above the prose,
   * for that reason.
   */
  links?: PositionLink[];
};

export type PositionLink = {
  /** Says what the destination IS, not where it lives — the host is shown too. */
  label: Localized;
  href: string;
};

/**
 * The structured half of a position, for the roles worth going deep on.
 *
 * Why a shape rather than more `body` paragraphs: a list of things you worked on
 * reads the same whether it was written by someone two years in or ten. What
 * separates the two is the reasoning — what the constraints were, which option
 * you turned down, and what the change actually bought. Freeform prose lets you
 * skip all three without noticing. Named slots don't.
 *
 * DO NOT fill this in for every role. Two of these carry more weight than six,
 * because the point is that these were the ones worth the space. Roles without
 * it fall back to `body` and look deliberate, not unfinished.
 */
export type CaseStudy = {
  /** The situation you walked into. Two sentences, not a company history. */
  context: Localized;
  /** Specifically yours, stated plainly — "I" not "we", or the rest is unreadable. */
  role: Localized;
  /** What made it hard: deadlines, legacy, headcount, latency budget, regulation. */
  constraints: Localized[];
  /**
   * The load-bearing part.
   *
   * `rejected` is not decoration — a decision with no discarded alternative is
   * just a description of what exists, and it's the alternative that shows you
   * understood the tradeoff rather than following the only path you could see.
   *
   * Optional for exactly one reason: a remembered alternative is worth a lot and an
   * invented one is worth less than nothing, because it's the first thing an
   * interviewer will push on. Omit the block until you can recall what was actually
   * on the table. The section simply doesn't render.
   */
  decisions?: { chose: Localized; rejected: Localized }[];
  /** What changed. Numbers if you have them; honest qualitative if you don't. */
  outcome: Localized[];
};

/**
 * Real content, all six roles. No placeholder text remains below.
 *
 * Every claim here came from Axel directly. Where a fact was missing it was left
 * out rather than filled in plausibly — which is why some roles carry no
 * `period`, why `decisions` is absent on two of them, and why several outcomes are
 * qualitative. That asymmetry is the honest kind: an interviewer can push on
 * anything on these pages and get an answer.
 *
 * Two conventions worth keeping when editing:
 *
 * 1. `summary` is where a role reaches search. The home list prefers `title` over
 *    it, so these strings appear nowhere on the site itself — they are the
 *    description in Google results and Slack unfurls (see data/pageMeta.ts). Keep
 *    them near 160 characters and make them say what the work WAS.
 * 2. `stack` holds technologies, not process. Confluence, Figma, InVision, Jira and
 *    "Agile" belong in the case study's prose, where they carry context; a chip row
 *    is scanned for capability and process tools dilute it.
 */
export const experience: Position[] = [
  {
    slug: "thecoo",
    company: "THECOO",
    title: "Senior Frontend / Full Stack Developer",
    city: { en: "Tokyo", es: "Tokio", ja: "東京" },
    country: { en: "Japan", es: "Japón", ja: "日本" },
    current: true,
    accent: "#6ee7ff",
    /*
     * No `period`. The role is eight months old, which puts the start date in either
     * December 2025 or January 2026 depending on the week, and a CV is the wrong place
     * to be approximately right about a date. The `current: true` badge already tells
     * a reader what they need; add the exact month and this fills in automatically.
     */
    stack: [
      "TypeScript",
      "React",
      "Express",
      "NestJS",
      "MySQL",
      "GCP",
      "OpenTelemetry",
      "Vite",
      "TanStack Query",
    ],
    summary: {
      en: "Senior frontend and full stack at THECOO: a MySQL upgrade audited end to end, OpenTelemetry and SLOs on GCP, webpack replaced by Vite, and project lead on a new tool, Kirari.",
      es: "Frontend senior y full stack en THECOO: una actualización de MySQL auditada de punta a punta, OpenTelemetry y SLOs en GCP, webpack reemplazado por Vite y liderazgo del nuevo proyecto Kirari.",
      ja: "THECOO でのシニアフロントエンド／フルスタック。MySQL バージョン更新の全面調査、GCP での OpenTelemetry と SLO 整備、webpack から Vite への移行、新規ツール Kirari のプロジェクトリードを担当。",
    },
    body: [
      {
        en: "Eight months of full stack work: a MySQL version upgrade checked connection by connection before anything moved, observability built on the backend with OpenTelemetry reporting into GCP, the frontend build replaced, and a new management tool — Kirari — where I work as project leader. I also run the daily meetings for the office.",
      },
    ],
    caseStudy: {
      context: {
        en: "Eight months, four pieces of full stack work: a database version upgrade, backend observability, a frontend build migration, and a new product tool. Database through to interface, which is the range I want from a role.",
      },
      role: {
        en: "Senior on the frontend, full stack in practice. On the database: every backend connection and query went through me ahead of the MySQL version upgrade, to establish whether the backend would survive it before it happened. On the backend: OpenTelemetry instrumentation reporting into GCP observability across the major endpoints, with SLOs and dashboards defined on top of it. On the frontend: webpack out, Vite in, and TanStack Query introduced so the client stops asking the backend for data it already holds. On Kirari, the new management tool, I work as project leader. Outside the code, I run the office's daily meetings.",
      },
      constraints: [
        {
          en: "A database version upgrade is not incremental. Every backend connection and every query is in scope, and \"will this still work\" has to be answered before the change rather than after it.",
        },
        {
          en: "An endpoint nobody can see into cannot be given a target. The instrumentation had to land before the SLOs meant anything, not alongside them.",
        },
      ],
      decisions: [
        {
          chose: {
            en: "Auditing every backend connection and query first, and deciding from that whether the MySQL upgrade could go ahead.",
          },
          rejected: {
            en: "Upgrading and dealing with whatever broke. Far faster to start, and it makes production the place you find out — on the one component with nothing underneath it to catch the fall.",
          },
        },
        {
          chose: {
            en: "TanStack Query on the client, so repeated reads are served from cache instead of from the backend.",
          },
          rejected: {
            en: "Letting the backend keep answering the same queries and scaling it to cope. It works, it costs money every month forever, and it treats a duplicated request as a capacity problem rather than a duplicated request.",
          },
        },
        {
          chose: {
            en: "Replacing webpack with Vite.",
          },
          rejected: {
            en: "Keeping a build configuration that already worked. No risk today — and it charges every developer on the team a few minutes of waiting every time they save a file.",
          },
        },
      ],
      outcome: [
        {
          en: "The major endpoints now report through OpenTelemetry into GCP, with SLOs and dashboards defined on them, so backend behaviour is something the team can point at rather than argue about.",
        },
        {
          en: "The frontend builds on Vite, and TanStack Query has taken a share of the repeated reads off the backend entirely.",
        },
        {
          en: "Kirari is under way with me as its project leader. And running the office's daily meetings has a second effect worth naming: eight months in, every developer here knows me, which is most of what makes work across teams possible at all.",
        },
      ],
    },
    /*
     * Fanicon is labelled as the company's product rather than "my work", because
     * the projects above (the upgrade, the observability, the build migration) are
     * described as platform work and Axel has not said which of them land on
     * Fanicon specifically. The label is true either way; tighten it once he
     * confirms.
     *
     * Worth knowing: the 3D scene already models Fanicon on the phone on the desk
     * (see the `poi.fanicon` label and public/fanicon-icon.png), so this link is the
     * first time that detail is backed by something clickable.
     */
    links: [
      {
        label: { en: "Fanicon, the product", es: "Fanicon, el producto", ja: "Fanicon（プロダクト）" },
        href: "https://service.fanicon.net/",
      },
      {
        label: { en: "The company", es: "La empresa", ja: "会社サイト" },
        href: "https://thecoo.co.jp/",
      },
    ],
  },
  {
    slug: "woven-by-toyota",
    company: "Woven by Toyota",
    title: "Senior Frontend / Full Stack Developer",
    city: { en: "Tokyo", es: "Tokio", ja: "東京" },
    country: { en: "Japan", es: "Japón", ja: "日本" },
    accent: "#a8b4ff",
    stack: [
      "TypeScript",
      "React",
      "Express",
      "Electron",
      "Recoil",
      "Python",
      "FastAPI",
      "WebSocket",
      "FlatBuffers",
      "MCAP",
      "Time-series DB",
    ],
    summary: {
      en: "Racing telemetry at Woven by Toyota: a TypeScript BFF over a time-series database, an 800,000-row table in the browser, and an Electron tool for engine calibration.",
      es: "Telemetría de competición en Woven by Toyota: un BFF en TypeScript sobre una base de datos de series temporales, una tabla de 800.000 filas en el navegador y una herramienta Electron para calibrar motores.",
      ja: "Woven by Toyota でのレース用テレメトリー開発。時系列データベースの前段に TypeScript の BFF を構築し、80 万行規模のテーブルをブラウザで描画、エンジン調整用の Electron ツールも担当しました。",
    },
    body: [
      {
        en: "Telemetry for racing: the data a car produces over a session, and the tools engineers read it with. I built the layer between the core services and the screen — an Express and TypeScript backend-for-frontend querying a time-series database and handing the client JSON already shaped for what it is about to draw — and the interfaces on the other end of it, including a desktop application for calibrating engines and sensors. What comes out of it feeds decisions about how the car is set up and how the race is run.",
      },
    ],
    caseStudy: {
      context: {
        en: "A racing session produces far more data than anyone can read directly: hundreds of thousands of samples per channel, arriving from the car's ECU and its DDU output. The engineers looking at it are deciding how to configure the car, so this tooling is not a dashboard — it is the instrument those decisions get made with.",
      },
      role: {
        en: "The whole path between the services and the screen. On the server: an Express and TypeScript BFF holding the backend-to-backend connections to the core services and the queries against the time-series database, so the client receives JSON shaped for the thing it is about to render rather than raw rows to sort out itself. On the client: the React and TypeScript interfaces that read it, including a calibration application built in Electron with Recoil over a Python and FastAPI backend.",
      },
      constraints: [
        {
          en: "The volume is not incidental. One table view means over 800,000 rows, and every graph is drawn across a high-volume series rather than a few dozen points.",
        },
        {
          en: "ECU metrics arrive in real time over WebSocket, so the interface has to stay responsive while it is still receiving.",
        },
        {
          en: "Engineers use this to decide how the car is configured and how a race is run. A chart that is merely plausible is worse than no chart at all.",
        },
      ],
      decisions: [
        {
          chose: {
            en: "A backend-for-frontend between the client and the core services, shaping the JSON on the server side.",
          },
          rejected: {
            en: "Letting the frontend call the core services and assemble the shape itself. Fewer moving parts — and it puts the cost of stitching and trimming telemetry on the least powerful machine in the chain, across the slowest link in it.",
          },
        },
        {
          chose: {
            en: "Infinite scrolling across the full 800,000 rows, rendering only what is on screen.",
          },
          rejected: {
            en: "Paging the table. Considerably simpler, and it breaks the one thing an engineer actually does with a session — scan continuously through it looking for the moment something changed.",
          },
        },
        {
          chose: {
            en: "MCAP read through FlatBuffers inside the calibration component, and an aggregation pattern behind the graphs.",
          },
          rejected: {
            en: "Decoding the same files into ordinary objects and plotting every sample. That costs a parse and a full copy before the first pixel, which is affordable once and not at session volume.",
          },
        },
      ],
      outcome: [
        {
          en: "A single table that scrolls through more than 800,000 rows in a browser, and graphs that stay usable at full session volume because they draw from aggregates rather than raw samples.",
        },
        {
          en: "A calibration tool for engine and sensor setup: real-time ECU metrics synchronised over WebSocket, MCAP encoded from DDU output and read through FlatBuffers, channels replayed as video, a map drawn from speed and geolocation, and user configuration persisted across the applications.",
        },
        {
          en: "The telemetry it surfaces is what car configuration and race decisions are made from — which is the reason any of the performance work above matters.",
        },
      ],
    },
    /*
     * woven.toyota resolves in English; the Gazoo Racing car lineup does not — its
     * /en/ path is a 404 — so that one stays Japanese. Worth knowing rather than
     * silently linking a dead page.
     */
    links: [
      {
        label: { en: "Woven by Toyota", es: "Woven by Toyota", ja: "Woven by Toyota" },
        href: "https://woven.toyota/en/",
      },
      {
        /* Not "(Japanese)" — that wrapped the label onto a second line and left one
           card taller than the other. The host and the arrow already say this leads
           to a Toyota site; the language is a one-click surprise, not a broken one. */
        label: { en: "Toyota Gazoo Racing", es: "Toyota Gazoo Racing", ja: "TOYOTA GAZOO Racing" },
        href: "https://toyotagazooracing.com/jp/carlineup/",
      },
    ],
  },
  {
    slug: "rakuten",
    company: "Rakuten",
    title: "Full Stack Developer, Project Lead",
    city: { en: "Tokyo", es: "Tokio", ja: "東京" },
    country: { en: "Japan", es: "Japón", ja: "日本" },
    period: "Mar 2021 – Jan 2025",
    accent: "#ff8a8a",
    /*
     * Trimmed to technologies, ordered by how much of the work they carried.
     * webpack, OpenCV, React Native, Kotlin, CodeBuild, OAuth 2.0 and PCI DSS are
     * deliberately NOT here — each appears in the prose below, where it has the
     * context that makes it mean something. A chip row of twenty names reads as a
     * keyword dump; the page text is what a recruiter's search actually scrapes.
     */
    stack: [
      "TypeScript",
      "JavaScript (ES6)",
      "React",
      "Node.js",
      "Express",
      "Java Spring Boot",
      "Clojure",
      "Cypress",
      "Docker",
      "AWS",
      "Aurora / MySQL",
      "Jenkins",
      "Splunk",
    ],
    summary: {
      en: "Payments engineering at Rakuten under PCI DSS: the SDK running on clients' checkout pages, a single sign-on service I proposed and then led, and React TypeScript migrations.",
      es: "Ingeniería de pagos en Rakuten bajo PCI DSS: el SDK que corre en las páginas de pago de los clientes, un servicio de inicio de sesión único que propuse y luego lideré, y migraciones a React con TypeScript.",
      ja: "PCI DSS 準拠のもとでの楽天の決済領域の開発。クライアントの決済ページで動く SDK、自ら提案し後にリードしたシングルサインオン基盤、React・TypeScript への移行を担当しました。",
    },
    body: [
      {
        en: "Four years on Rakuten's payment surfaces, under PCI DSS throughout: PayVault.js, the SDK that loads on the client's own checkout page; the internal tools business teams use to operate credit card products; and the older frontends that needed to become React and TypeScript. The range of the work is the point — it runs from a browser bundle's byte count, through an OAuth 2.0 sign-on service, to computer vision on a phone camera.",
      },
    ],
    caseStudy: {
      context: {
        en: "The payment products had accumulated the shape you would expect at that size: every application with its own login, frontends predating TypeScript, and a credit card cron system that only a developer could change. All of it inside PCI DSS scope, which settles what you may do with card data before any other question gets asked.",
      },
      role: {
        en: "Full stack, and it widened over four years. I started on PayVault.js — cutting its client-side load time with code splitting, breaking up oversized functions and shrinking the webpack build — and built out its Cypress end-to-end and regression suites so that a release had something to fail against before production rather than after. Then I proposed folding every application's separate login into one project, was made project lead on the strength of that proposal, and built the service from scratch on OAuth 2.0 with MFA. Alongside it: planning and running the migration of the older frontends to React with TypeScript, a Node and React tool for the business teams, moving every Jenkins job to AWS CodeBuild, and presenting the JavaScript stack choices to the department. The last project was Card Scan — card capture by camera in a WebView across the checkout pages, built with OpenCV, React Native and Android Studio in Kotlin.",
      },
      constraints: [
        {
          en: "PCI DSS applied to real credit card information the whole time. It fixes what may be stored, logged and transmitted — including by the tooling and the logs, not only by the payment path itself.",
        },
        {
          en: "PayVault.js loads on someone else's checkout page. Its weight is spent from the client's page budget rather than ours, and a regression in it breaks a payment on a site we do not control.",
        },
        {
          en: "The final project needed skills the team did not have yet — OpenCV, React Native, Android Studio, Kotlin — so learning them was part of delivering it rather than preparation for it.",
        },
      ],
      decisions: [
        {
          chose: {
            en: "One sign-on service for every application, on OAuth 2.0 with MFA — proposed rather than assigned.",
          },
          rejected: {
            en: "Leaving each application with the login it already had. Cheaper for every individual team, and it makes each of them a separate place for the same account to be compromised — and a separate place to add MFA later.",
          },
        },
        {
          chose: {
            en: "TypeScript for the migrated frontends, so the endpoint and validation contracts between frontend and backend are written down somewhere a compiler checks them.",
          },
          rejected: {
            en: "Migrating to React and staying in JavaScript. Faster, and it leaves those contracts in documentation and in the heads of whoever wrote the endpoint — which holds until that person changes team.",
          },
        },
        {
          chose: {
            en: "Handing the business team calendars and schedules they operate themselves, so the credit card crons stopped being a developer's errand.",
          },
          rejected: {
            en: "Continuing to take each schedule change as a request into the development queue. Less to build, and a permanent tax on both teams — one waiting, one interrupted.",
          },
        },
      ],
      outcome: [
        {
          en: "The business team's tool came in at least 60% faster for the work it replaced, and routine credit card schedule changes stopped needing a developer at all.",
        },
        {
          en: "Single sign-on shipped from scratch on OAuth 2.0 with MFA — and the proposal behind it is what moved me from building the applications to leading the project.",
        },
        {
          en: "Every Jenkins job moved to AWS CodeBuild, and the older frontends came out the other side of the migration in React and TypeScript.",
        },
      ],
    },
    /*
     * No link to the work itself, and there cannot be one: payment SDKs and internal
     * tooling are not publicly browsable. The standard is linked instead — PCI DSS is
     * the constraint that shaped everything here, and a reader who does not know the
     * acronym should be able to find out in one click rather than skip the point.
     */
    links: [
      {
        label: { en: "Rakuten", es: "Rakuten", ja: "楽天" },
        href: "https://global.rakuten.com/corp/about/",
      },
      {
        label: {
          en: "PCI DSS, the standard",
          es: "PCI DSS, el estándar",
          ja: "PCI DSS（準拠基準）",
        },
        href: "https://www.pcisecuritystandards.org/standards/pci-dss/",
      },
    ],
  },
  {
    slug: "banco-consorcio",
    company: "Banco Consorcio",
    title: "Full Stack Developer",
    city: { en: "Santiago", ja: "サンティアゴ" },
    country: { en: "Chile", ja: "チリ" },
    accent: "#8ee0a8",
    /*
     * TypeScript leads because it is the fact that spans both halves — one language
     * from the form to the service — rather than a detail of either.
     *
     * "NestJS", not "Node.js": Nest implies Node, so listing both says nothing twice,
     * and the framework is the part that tells a reader what the code looked like.
     *
     * Figma is left out for the same reason InVision is on Sodexo: it says where the
     * designs came from, not what the thing was built with.
     */
    stack: ["TypeScript", "Vue.js", "Vuetify", "NestJS", "AWS", "SonarQube"],
    summary: {
      en: "Bank-switching flow for Consorcio — a customer arriving from another bank picks the products they want, current account to insurance, and applies for them in one pass.",
      es: "Flujo de portabilidad para Consorcio: quien llega desde otro banco elige los productos que quiere, de cuenta corriente a seguros, y los solicita de una vez.",
      ja: "コンソルシオ銀行の口座切り替え（ポータビリティ）フロー。他行から移る顧客が、当座預金から保険まで必要な商品を選び、まとめて申し込めます。",
    },
    body: [
      {
        en: "Consorcio needed the arrival path for customers coming from another bank: choose what you want — a current account, a savings account, one of several insurance products — and apply for all of it in a single pass rather than one form at a time. Vue.js with Vuetify on the front, NestJS on the back, TypeScript on both sides of it, running on AWS from Figma designs.",
      },
    ],
    caseStudy: {
      context: {
        en: "Someone switching banks has already made the decision; every additional form after that point is a chance to abandon it. The job was to take a customer from wanting to move to having applied for several products at once, without the process feeling like several processes.",
      },
      role: {
        en: "I led the team. In practice that was two jobs: the technical one — sharing what I knew, and working through the deployment process with both the frontend and backend developers rather than leaving it to whoever hit it first — and representing the work in planning alongside the product owner and the scrum master. Learning technology the project needed and bringing it back to the team was part of it.",
      },
      constraints: [
        {
          en: "Several products in one flow — current account, savings, insurance — each with its own application rules, all of it presented to the customer as a single decision.",
        },
        {
          en: "Frontend and backend both had to reach production, and the deployment path was something people needed walking through rather than something that ran itself.",
        },
      ],
      outcome: [
        {
          en: "Live on Consorcio's site: the portability page linked above is the flow. It is the piece of my work that is easiest to check, because you can go and use it.",
        },
      ],
    },
    links: [
      {
        label: { en: "The product, live", es: "El producto, en producción", ja: "稼働中のプロダクト" },
        href: "https://sitio.consorcio.cl/banca-personas/portabilidad",
      },
      {
        label: { en: "The bank", es: "El banco", ja: "銀行サイト" },
        href: "https://www.bancoconsorcio.cl/",
      },
    ],
  },
  {
    slug: "sodexo",
    company: "Sodexo",
    title: "Full Stack Developer",
    city: { en: "Santiago", ja: "サンティアゴ" },
    country: { en: "Chile", ja: "チリ" },
    accent: "#ffc46e",
    /*
     * Technologies only. Jenkins earns its place because it is where the build and
     * the coverage gate live; Confluence, InVision and "Agile" do not — they are how
     * the team worked, which belongs in the case study's prose rather than in a row
     * of chips a reader scans for capability.
     */
    stack: [
      "Angular",
      "Spring Boot",
      "Oracle",
      "Eureka",
      "WebSocket",
      "JUnit",
      "SonarQube",
      "Jenkins",
    ],
    summary: {
      en: "Booking platform for corporate ground transport — Spring Boot microservices behind an Angular app, each one token-protected and held to JUnit and SonarQube coverage.",
      es: "Plataforma de reservas de transporte corporativo: microservicios en Spring Boot detrás de una app Angular, cada uno protegido por token y con cobertura exigida en JUnit y SonarQube.",
      ja: "法人向け送迎サービスの予約プラットフォーム。Angular の画面の背後に Spring Boot のマイクロサービス群を構築し、各サービスをトークンで保護、JUnit と SonarQube のカバレッジで担保しました。",
    },
    body: [
      {
        en: "Sodexo runs a ground transport service — professional drivers taking people to meetings and to the airport, where the point of the product is that the ride is simply there. This is the platform behind it: an Angular frontend over a set of Spring Boot microservices and an Oracle database.",
      },
    ],
    caseStudy: {
      context: {
        en: "A passenger has a meeting or a flight, so the service either arrives or it has failed — there is no partial credit. The platform behind it was built as a set of microservices rather than one application.",
      },
      role: {
        en: "Mostly the backend. I built the Spring Boot services, each with its own token-based authentication and registered through Eureka for discovery, and covered them with JUnit tests and mocks against a SonarQube coverage bar. Builds and deployment ran through Jenkins; the team worked in an Agile cycle documented in Confluence, from InVision designs.",
      },
      constraints: [
        {
          en: "Authentication could not sit only at the edge. Each service had to establish who was calling it on its own, rather than trusting a request because it had already made it inside.",
        },
        {
          en: "Coverage was part of finishing a service, not a later pass: a service was done when its JUnit suite and its SonarQube numbers said so.",
        },
      ],
      outcome: [
        {
          en: "Every service went out with the same three things attached — its own token authentication, its own test suite, its own coverage report. The bar was per service rather than per release, which is the only version of that bar that survives a system split into many small pieces.",
        },
      ],
    },
  },
  {
    slug: "seabc",
    company: "SEABC",
    title: "Full Stack Developer",
    city: { en: "Vancouver", ja: "バンクーバー" },
    country: { en: "Canada", es: "Canadá", ja: "カナダ" },
    accent: "#c4b5fd",
    stack: ["Angular", "Laravel", "MySQL"],
    summary: {
      en: "Online certificate platform for the Structural Engineers Association of BC: registration, payment, course materials and grades, for administrators, teachers and students.",
      es: "Plataforma de certificación en línea para la asociación de ingenieros estructurales de BC: inscripción, pago, materiales y notas para administradores, profesores y estudiantes.",
      ja: "ブリティッシュコロンビア州構造技術者協会のオンライン認定プラットフォーム。管理者・講師・学生向けに、登録・決済・教材・成績を扱います。",
    },
    body: [
      {
        en: "SEABC runs a structural engineering certificate programme, taken by students through the University of British Columbia and from abroad. The platform is the whole administrative surface of that programme: online registration and payment, the course materials teachers upload, and the grades and enrolment status each student checks. Administrators, teachers and students all work in the same responsive system, each with their own view of it and their own rights over the same records.",
      },
    ],
    caseStudy: {
      context: {
        en: "The certificate programme needed to run online end to end — enrolment, payment, coursework and results — for students at UBC and applying from overseas. There was no team when it started: the project began at the conversation with the customer and the product owner.",
      },
      role: {
        en: "Mine end to end, and unusually wide for the title. I gathered the requirements with the customer and the product owner, designed the database and wrote its diagrams and documentation, chose the stack, then hired the developers to match those requirements — and built the frontend, backend and database work myself alongside them, in an Agile cycle with the customer.",
      },
      constraints: [
        {
          en: "Three kinds of user on one system — administrators, teachers and students — each needing a different view of, and different rights over, the same records.",
        },
        {
          en: "Students register and pay from overseas, so those flows had to work unattended and be right the first time.",
        },
        {
          en: "Fully responsive, because students and teachers use whatever device they have rather than a machine on campus.",
        },
        {
          en: "No team at the start, so the requirements had to be defined precisely enough to hire against them before any code existed.",
        },
      ],
      /*
       * `decisions` is deliberately absent, not forgotten. See the note on the type:
       * an invented rejected alternative is worse than none, and the real ones — why
       * Angular and Laravel won, what else was on the table — are not mine to guess.
       */
      outcome: [
        {
          en: "In production, and still the tool SEABC's administrators, teachers and students use for the programme. Both the association and the running platform are linked above.",
        },
      ],
    },
    /*
     * The strongest thing on this page: the work is public and can be clicked.
     * The platform's landing page lists the courses without a login, so a visitor
     * reaches the real product rather than a sign-in wall.
     */
    /* Work first, company second. The platform is the thing being evidenced; the
       association is context for it. */
    links: [
      {
        label: {
          en: "The platform, live",
          es: "La plataforma, en producción",
          ja: "稼働中のプラットフォーム",
        },
        href: "https://app.class-bit.com/SEABC",
      },
      {
        label: { en: "The association", es: "La asociación", ja: "協会サイト" },
        href: "https://www.seabc.ca/",
      },
    ],
  },
];

/**
 * Contact address, in one place.
 *
 * It was written out in four separate files — the nav, the home page's link, and
 * twice in the command palette — which is exactly how a portfolio ends up shipping
 * with an old address in the one spot nobody re-read.
 */
export const CONTACT_EMAIL = "axel.chavez6@gmail.com";

export function findPosition(slug: string | undefined): Position | undefined {
  return experience.find((p) => p.slug === slug);
}
