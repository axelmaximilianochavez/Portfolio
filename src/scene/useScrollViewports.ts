import { useEffect, type RefObject } from "react";

/**
 * How many viewport heights the page has been scrolled, published in two forms
 * from a single listener: a ref for the render loop, and a `--scroll-vh` CSS
 * variable for the DOM.
 *
 * VIEWPORTS, not page fraction. Page fraction seemed like the obvious unit and
 * was the wrong one: everything that reads scroll here cares about a fixed
 * layout distance — how far the hero has travelled, when the first panel reaches
 * the viewport — and those distances don't move when content is appended lower
 * down. Page fraction does. Adding the Experience section took the scroll range
 * from 1784px to 2401px, which silently re-tuned the camera dolly; before that,
 * adding the `.reveal` spacer did the same thing. In viewports both are stable.
 *
 * It also drops a layout cost: page fraction needed `documentElement.scrollHeight`,
 * which forces a synchronous reflow, plus a ResizeObserver to catch route changes
 * altering the document height. `innerHeight` is a cheap property read, so this
 * needs neither.
 *
 * Module-level singleton, refcounted so the listeners exist only while something
 * is mounted and StrictMode's double-mount is harmless.
 */
const viewports = { current: 0 };

let consumers = 0;

function read() {
  viewports.current = Math.max(0, window.scrollY / Math.max(1, window.innerHeight));
  document.documentElement.style.setProperty(
    "--scroll-vh",
    String(viewports.current),
  );
}

function attach() {
  read();
  window.addEventListener("scroll", read, { passive: true });
  window.addEventListener("resize", read);
}

function detach() {
  window.removeEventListener("scroll", read);
  window.removeEventListener("resize", read);
}

export function useScrollViewports(): RefObject<number> {
  useEffect(() => {
    consumers += 1;
    if (consumers === 1) attach();

    return () => {
      consumers -= 1;
      if (consumers === 0) detach();
    };
  }, []);

  return viewports;
}
