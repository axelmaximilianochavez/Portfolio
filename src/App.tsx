import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router";
import { CommandPalette } from "./components/CommandPalette";
import { DocumentMeta } from "./components/DocumentMeta";
import { EggToast } from "./components/EggToast";
import { FocusChip } from "./components/FocusChip";
import { GamingTouch } from "./components/GamingTouch";
import { Nav } from "./components/Nav";
import { SceneBoundary } from "./components/SceneBoundary";
import { SceneSkeleton } from "./components/SceneSkeleton";
import { ScrollToTop } from "./components/ScrollToTop";
import { SiteFooter } from "./components/SiteFooter";
import { TerminalInput } from "./components/TerminalInput";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import Project from "./pages/Project";
import Work from "./pages/Work";

/**
 * Loaded in its own chunk (three.js and friends, most of the JS), so the
 * page text can render before it arrives. Nothing outside src/scene may
 * import three, or it ends up in the first download again.
 */
const Scene = lazy(() => import("./scene/Scene").then((m) => ({ default: m.Scene })));

/**
 * `<Scene />` sits OUTSIDE `<Routes>` on purpose: it holds the WebGL context
 * and must never unmount, or every navigation would pay for context creation,
 * shader compilation, and environment prefiltering again. The scene reacts to
 * the route from inside instead — see scene/sceneConfig.ts.
 */
export default function App() {
  return (
    <>
      <SceneBoundary>
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </SceneBoundary>
      <SceneSkeleton />
      <div className="nav-scrim" aria-hidden="true" />
      <Nav />
      <ScrollToTop />
      <DocumentMeta />

      <main className="content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/work/:slug" element={<Work />} />
          <Route path="/projects/:slug" element={<Project />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <SiteFooter />

      <FocusChip />
      <GamingTouch />
      <EggToast />
      <TerminalInput />
      <CommandPalette />
    </>
  );
}
