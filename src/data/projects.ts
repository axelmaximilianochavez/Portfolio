// Relative on purpose: vite.config.ts loads this file, before the @ alias exists.
import type { Localized } from "../i18n/messages.ts";
import type { PositionLink } from "./experience.ts";

/**
 * Side projects ("After hours" on the home page). Route: /projects/:slug.
 *
 * Facts come from each project's own repo (package.json, code comments,
 * CLAUDE.md). Like experience.ts: short lines are in three languages, long
 * paragraphs are English and fall back.
 */
export type Project = {
  slug: string;
  name: string;
  /** Scene accent on this route, and the list's hover colour. */
  accent: string;
  /** One line for the home list. */
  tagline: Localized;
  /** ~155 chars, for search results and link previews. */
  summary: Localized;
  /** What it is: platform / kind of app. */
  kind: Localized;
  status: Localized;
  stack: string[];
  body: Localized[];
  links?: PositionLink[];
  /**
   * Images in public/. Add a file and an entry here to show it; the
   * section is hidden while the list is empty.
   */
  shots?: Shot[];
};

export type Shot = {
  src: string;
  alt: Localized;
  width: number;
  height: number;
};

const IN_DEVELOPMENT: Localized = { en: "In development", es: "En desarrollo", ja: "開発中" };

export const projects: Project[] = [
  {
    slug: "landfall",
    name: "Landfall",
    accent: "#ff7a4d",
    tagline: {
      en: "A trip planner for groups: one timeline, shared costs and reminders.",
      es: "Un planificador de viajes en grupo: un itinerario, gastos compartidos y recordatorios.",
      ja: "グループ旅行のプランナー。旅程、費用の割り勘、リマインダーをひとつに。",
    },
    summary: {
      en: "Landfall, a trip planner for iOS and Android built with Expo and React Native: itinerary timeline, maps, weather, shared expenses and reminders, stored locally in SQLite.",
      es: "Landfall, planificador de viajes para iOS y Android con Expo y React Native: itinerario, mapas, clima, gastos compartidos y recordatorios, guardado en SQLite local.",
      ja: "Landfall：Expo と React Native で作る iOS／Android 向け旅行プランナー。旅程、地図、天気、割り勘、リマインダーをローカルの SQLite に保存。",
    },
    kind: {
      en: "Mobile app · iOS and Android",
      es: "App móvil · iOS y Android",
      ja: "モバイルアプリ · iOS／Android",
    },
    status: IN_DEVELOPMENT,
    stack: [
      "TypeScript",
      "React Native",
      "Expo",
      "Expo Router",
      "NativeWind",
      "SQLite",
      "Drizzle ORM",
      "React Native Maps",
      "Reanimated",
      "EAS Build",
    ],
    body: [
      {
        en: "A trip planner for iOS and Android. One timeline holds the flights, stays and places of a trip, with a map of the route, the weather for each day, and photos saved to each place.",
      },
      {
        en: "Made for travelling with other people: invite them with a link, log what each person paid, and split costs equally down to the last yen. The split is worked out once and stored, so the balances always add up.",
      },
      {
        en: "Local first: everything lives in SQLite on the phone, with Drizzle for the schema and migrations. Reminders are worked out from the itinerary and scheduled as local notifications. Flight details come from AeroDataBox, addresses from Google Places, and weather from Open-Meteo. Android builds go through EAS.",
      },
    ],
    links: [
      {
        label: { en: "Source code", es: "Código fuente", ja: "ソースコード" },
        href: "https://github.com/axelmaximilianochavez/Landfall",
      },
    ],
  },
  {
    slug: "holocron-archive",
    name: "Holocron Archive",
    accent: "#7cc8ff",
    tagline: {
      en: "A data explorer for SWAPI, the public Star Wars API, over a 3D starfield.",
      es: "Un explorador de datos para SWAPI, la API pública de Star Wars, sobre un campo de estrellas 3D.",
      ja: "公開 Star Wars API（SWAPI）のデータエクスプローラー。背景は 3D の星空。",
    },
    summary: {
      en: "Holocron Archive, a SvelteKit app for SWAPI: films, people, planets, species, starships and vehicles, with a three.js starfield built in Threlte.",
      es: "Holocron Archive, una app en SvelteKit para SWAPI: películas, personajes, planetas, especies, naves y vehículos, con un campo de estrellas en three.js con Threlte.",
      ja: "Holocron Archive：SvelteKit で作った SWAPI のビューア。映画、人物、惑星、種族、宇宙船、乗り物を表示し、背景は Threlte（three.js）の星空。",
    },
    kind: { en: "Web app", es: "App web", ja: "Web アプリ" },
    status: IN_DEVELOPMENT,
    stack: [
      "TypeScript",
      "Svelte 5",
      "SvelteKit",
      "Threlte",
      "three.js",
      "Tailwind CSS",
      "shadcn-svelte",
      "TanStack Table",
    ],
    body: [
      {
        en: "A SvelteKit app over SWAPI. Films, people, planets, species, starships and vehicles each have their own page. Data is loaded without blocking the page: skeletons show first and fill in when the API answers.",
      },
      {
        en: "Behind the content is a starfield of 2,500 points, drawn with Threlte, the Svelte renderer for three.js, so the page feels like a view into space. The interface is shadcn-svelte and Tailwind, with a light and a dark theme.",
      },
    ],
    links: [
      {
        label: { en: "Source code", es: "Código fuente", ja: "ソースコード" },
        href: "https://github.com/axelmaximilianochavez/Holocron-Archive",
      },
    ],
    shots: [
      {
        src: "/projects/holocron-archive/home.jpg",
        alt: {
          en: "Holocron Archive home page: the title over a black 3D starfield.",
          es: "Inicio de Holocron Archive: el título sobre un campo de estrellas 3D negro.",
          ja: "Holocron Archive のトップページ。黒い 3D の星空にタイトル。",
        },
        width: 1456,
        height: 816,
      },
      {
        src: "/projects/holocron-archive/films.jpg",
        alt: {
          en: "Films page: six cards with episode number, director, release date and producers.",
          es: "Página de películas: seis tarjetas con episodio, director, fecha de estreno y productores.",
          ja: "映画ページ。エピソード番号、監督、公開日、プロデューサーを表示する 6 枚のカード。",
        },
        width: 1456,
        height: 816,
      },
      {
        src: "/projects/holocron-archive/starships.jpg",
        alt: {
          en: "Starships page: a grid of cards with class, manufacturer, cost and hyperdrive rating.",
          es: "Página de naves: tarjetas con clase, fabricante, costo e hiperimpulsor.",
          ja: "宇宙船ページ。クラス、製造元、価格、ハイパードライブを表示するカード一覧。",
        },
        width: 1456,
        height: 816,
      },
    ],
  },
  {
    slug: "chillroom",
    name: "ChillRoom",
    accent: "#b98cff",
    tagline: {
      en: "A cosy multiplayer game in Unity: a living room for up to five friends.",
      es: "Un juego multijugador acogedor en Unity: una sala de estar para hasta cinco amigos.",
      ja: "Unity で作る、最大 5 人で集まれるリビングルームのマルチプレイヤーゲーム。",
    },
    summary: {
      en: "ChillRoom, a Unity 6 game for Mac and Windows: a lobby room for up to five players, built from code, with procedural textures and lofi music.",
      es: "ChillRoom, un juego en Unity 6 para Mac y Windows: una sala para hasta cinco jugadores, construida por código, con texturas y música lofi procedurales.",
      ja: "ChillRoom：Mac／Windows 向けの Unity 6 ゲーム。最大 5 人のロビールームをコードで生成し、テクスチャと lofi 音楽もプロシージャルに。",
    },
    kind: {
      en: "PC game · Mac and Windows",
      es: "Juego de PC · Mac y Windows",
      ja: "PC ゲーム · Mac／Windows",
    },
    status: IN_DEVELOPMENT,
    stack: ["Unity 6", "C#", "URP", "Input System", "Mixamo"],
    body: [
      {
        en: "A game for Mac and Windows, made in Unity 6 with C# and the Universal Render Pipeline. Phase one is the lobby: a living room where up to five players hang out together, with Steam planned for later.",
      },
      {
        en: "The room is built by code: an editor menu generates the whole scene, so changes go into the builders, not into hand-placed objects. The textures are generated in code too, and so is the lofi music playing from the speakers.",
      },
      {
        en: "Almost everything can be used: sit on the sofa or at the dining table, open the fridge, turn on the TV and its cartoon, the Christmas tree lights and the wall panels. Graphics use bloom, tone mapping, SSAO and MSAA. Next up: online play for five, with real voice chat.",
      },
    ],
  },
];

export function findProject(slug: string | undefined): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
