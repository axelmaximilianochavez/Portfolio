/**
 * Small seeded random: the same seed gives the same numbers every time, so
 * stars, windows and levels stay put between frames and visits. 0..1.
 */
export function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
