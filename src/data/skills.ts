import type { TranslationKey } from "../i18n/messages.ts";

/**
 * The skills list from the CV, grouped.
 *
 * Grouped rather than one long row because an undifferentiated wall of forty
 * technologies tells a reader nothing about shape — whether this is a frontend
 * person who can deploy, or a backend person who can style a button. The groups
 * are the answer to that, and the order is deliberate: front-end first, because
 * that is the emphasis, and the rest in the order someone scanning for a specific
 * capability would look.
 *
 * Names are not translated. "React" is React in every language, and a Japanese
 * reader searching for it is searching for the Latin string.
 *
 * Spellings are normalised to each project's own: TypeScript, jQuery, FastAPI,
 * NestJS, FlatBuffers. A CV that writes "Typescript" and "Fast API" reads as
 * someone who has not looked closely at the thing they are claiming to know.
 */
export type SkillGroup = {
  /** i18n key for the group label. */
  label: TranslationKey;
  items: string[];
};

export const skills: SkillGroup[] = [
  {
    label: "skills.frontend",
    items: [
      "JavaScript (ES6+)",
      "TypeScript",
      "React",
      "Vue.js",
      "Next.js",
      "Nuxt.js",
      "Redux",
      "Recoil",
      "Zustand",
      "MUI",
      "Vuetify",
      "Tailwind",
      "Sass",
      "HTML5",
      "CSS",
      "jQuery",
      "Electron",
      "Figma",
      "InVision",
    ],
  },
  {
    label: "skills.backend",
    items: [
      "Node.js",
      "Express",
      "NestJS",
      "Java Spring Boot",
      "Python",
      "FastAPI",
      "Microservices",
    ],
  },
  {
    label: "skills.data",
    items: ["SQL", "MySQL", "PostgreSQL", "Oracle", "MongoDB", "Aurora"],
  },
  {
    label: "skills.devops",
    items: [
      "Git",
      "Docker",
      "AWS (EC2, S3, Aurora)",
      "GCP",
      "Jenkins",
      "GitHub Actions",
      "CI/CD",
      "Cypress",
      "Jest",
      "Splunk",
      "OpenTelemetry",
      "Confluence",
    ],
  },
  {
    label: "skills.methods",
    items: [
      "Agile (Scrum / Kanban)",
      "Test-driven development",
      "Domain-driven design",
    ],
  },
  {
    /*
     * The group that does the most work on this page. Everything above is shared
     * with most of the field; computer vision, a card-data compliance regime and
     * two binary telemetry formats are not, and each one is attached to a specific
     * role a reader can go and check.
     */
    label: "skills.specialised",
    items: [
      "OpenCV (computer vision)",
      "PCI DSS",
      "FlatBuffers",
      "MCAP / MF4 telemetry",
    ],
  },
];
