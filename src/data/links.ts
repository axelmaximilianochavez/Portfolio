/**
 * Profile links for the contact page.
 *
 * The filter below stays: an entry with an empty href is dropped rather than
 * rendered, so adding a placeholder for a profile you don't have yet can't ship a
 * dead link.
 *
 * Keep these in sync with the `sameAs` array in index.html's JSON-LD — that is the
 * field telling search engines these profiles and this site are the same person,
 * and it is the one place a stale URL does damage quietly.
 */
export type Profile = { label: string; href: string };

const PROFILES: Profile[] = [
  { label: "GitHub", href: "https://github.com/axelmaximilianochavez" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/axel-chavez" },
];

export const profiles = PROFILES.filter((profile) => profile.href.length > 0);

/** This site's own code. Shown in the footer and the command palette. */
export const SOURCE_URL = "https://github.com/axelmaximilianochavez/Portfolio";

/** License of the 3D character (made with Meshy, free plan). */
export const MODEL_LICENSE = "https://creativecommons.org/licenses/by/4.0/";
