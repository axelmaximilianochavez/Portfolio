import { useEffect } from "react";
import { useLocation } from "react-router";

/**
 * Declarative-mode router has no built-in scroll restoration, and a persistent
 * canvas means the page never reloads — so a deep-linked project would
 * otherwise open at whatever scroll offset the previous route was at.
 */
export function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    // A link like "/#projects" lands on that section, not the top.
    const target = hash ? document.getElementById(hash.slice(1)) : null;
    if (target) target.scrollIntoView({ behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash]);

  return null;
}
