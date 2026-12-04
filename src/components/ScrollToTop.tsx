import { useEffect } from "react";
import { useLocation } from "react-router";

/**
 * Declarative-mode router has no built-in scroll restoration, and a persistent
 * canvas means the page never reloads — so a deep-linked project would
 * otherwise open at whatever scroll offset the previous route was at.
 */
export function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}
