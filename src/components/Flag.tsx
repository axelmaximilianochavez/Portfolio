/**
 * Country flags as inline SVG, keyed by country name.
 *
 * Not emoji. `🇯🇵` has no glyph in Windows' system font, so Chrome on Windows
 * falls back to rendering the underlying regional-indicator letters — "JP",
 * "CL", "CA". That's informative but it reads as a broken image, and it means
 * the list looks different depending on the visitor's OS.
 *
 * Not a flag package either: only three countries appear here, and two of them
 * are pure geometry. Everything below is drawn in an 18×12 viewBox (the standard
 * 3:2 flag ratio), with the Chilean star and the maple leaf computed rather than
 * eyeballed.
 */

const FLAGS: Record<string, () => React.ReactElement> = {
  Japan: () => (
    <>
      <rect width="18" height="12" fill="#fff" />
      {/* Official spec: disc diameter is 3/5 of the height, dead centre. */}
      <circle cx="9" cy="6" r="3.6" fill="#bc002d" />
    </>
  ),

  Chile: () => (
    <>
      <rect width="18" height="12" fill="#fff" />
      <rect y="6" width="18" height="6" fill="#d52b1e" />
      <rect width="6" height="6" fill="#0039a6" />
      <polygon
        fill="#fff"
        points="3.00,1.20 3.42,2.42 4.71,2.44 3.68,3.22 4.06,4.46 3.00,3.72 1.94,4.46 2.32,3.22 1.29,2.44 2.58,2.42"
      />
    </>
  ),

  Canada: () => (
    <>
      <rect width="18" height="12" fill="#fff" />
      <rect width="4.5" height="12" fill="#d52b1e" />
      <rect x="13.5" width="4.5" height="12" fill="#d52b1e" />
      {/* Simplified 26-point leaf, 7.2 × 8.0 of the 18×12 field — sized to fill
          the central white square the way the real flag does. At 5.6 wide it read
          as a small red smudge rather than a leaf. At this render size the lobes
          and notches are what register; the true curve's detail is sub-pixel. */}
      <polygon
        fill="#d52b1e"
        points="9.00,2.00 9.43,3.12 10.30,2.88 10.08,4.08 11.16,3.76 11.02,4.64 12.24,5.36 11.45,6.16 11.74,6.80 10.15,6.64 9.79,7.12 10.15,9.60 9.43,9.36 9.00,10.00 8.57,9.36 7.85,9.60 8.21,7.12 7.85,6.64 6.26,6.80 6.55,6.16 5.76,5.36 6.98,4.64 6.84,3.76 7.92,4.08 7.70,2.88 8.57,3.12"
      />
    </>
  ),
};

/**
 * `aria-hidden` on purpose: the country name is always written next to the flag,
 * so announcing it would just duplicate. Renders nothing for an unknown country
 * rather than a broken placeholder.
 */
export function Flag({ country }: { country: string }) {
  const draw = FLAGS[country];
  if (!draw) return null;

  return (
    <svg className="flag" viewBox="0 0 18 12" aria-hidden="true" focusable="false">
      {draw()}
    </svg>
  );
}
