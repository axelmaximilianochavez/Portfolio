/**
 * Subsequence matcher for the command palette.
 *
 * Hand-rolled rather than a dependency: the whole thing is 40 lines, and a
 * fuzzy-search package would be a bigger download than the command list it
 * searches.
 *
 * Scoring, not just a boolean, because "sn" should rank the snowboards above
 * "Banco Consorcio" even though both contain an s followed by an n. Three
 * signals do that: characters matched back-to-back are worth far more than
 * scattered ones, a match at a word boundary beats one mid-word, and a match at
 * position 0 beats everything.
 */

/**
 * Folds away case and diacritics so "Japon" finds "Japón" and "consorcio" finds
 * "Consorcio". NFD splits an accented character into base + combining mark, and
 * the range below is the combining-marks block.
 *
 * Japanese needs no folding — kana and kanji have no case and no accents — which
 * is why every command also carries Latin keywords: a visitor reading the site
 * in Japanese may still type "snow" or "pc".
 */
export function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const BOUNDARY = /[\s\-_/·、。,.()]/;

/**
 * Returns a score (higher is better) or `null` when `query` is not a
 * subsequence of `haystack`. An empty query matches everything at score 0, which
 * is what shows the full command list when the palette opens.
 */
export function fuzzyScore(query: string, haystack: string): number | null {
  if (!query) return 0;

  const q = fold(query);
  const h = fold(haystack);

  let score = 0;
  let hi = 0;
  let streak = 0;

  for (let qi = 0; qi < q.length; qi++) {
    const char = q[qi];
    const found = h.indexOf(char, hi);
    if (found === -1) return null;

    if (found === 0) {
      score += 12;
    } else if (found === hi && qi > 0) {
      // Contiguous with the previous match. Ramps with the streak so a long
      // exact run dominates a scattering of single hits.
      streak += 1;
      score += 8 + streak * 2;
    } else {
      streak = 0;
      score += BOUNDARY.test(h[found - 1]) ? 6 : 1;
      // Skipping ahead costs a little, so earlier matches win ties.
      score -= Math.min(3, (found - hi) * 0.1);
    }

    hi = found + 1;
  }

  // Shorter haystacks are more likely to be what was meant: "PC" over
  // "Placeholder — platform and tooling work…".
  return score - h.length * 0.05;
}
