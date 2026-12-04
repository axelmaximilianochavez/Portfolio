import { Route, Routes } from "react-router";
import { CommandPalette } from "./components/CommandPalette";
import { DocumentMeta } from "./components/DocumentMeta";
import { FocusChip } from "./components/FocusChip";
import { Loader } from "./components/Loader";
import { Nav } from "./components/Nav";
import { ScrollToTop } from "./components/ScrollToTop";
import { Scene } from "./scene/Scene";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import Work from "./pages/Work";

/**
 * `<Scene />` sits OUTSIDE `<Routes>` on purpose: it holds the WebGL context
 * and must never unmount, or every navigation would pay for context creation,
 * shader compilation, and environment prefiltering again. The scene reacts to
 * the route from inside instead — see scene/sceneConfig.ts.
 */
export default function App() {
  return (
    <>
      <Scene />
      <div className="nav-scrim" aria-hidden="true" />
      <Nav />
      <ScrollToTop />
      <DocumentMeta />

      <main className="content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/work/:slug" element={<Work />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <FocusChip />
      <CommandPalette />
      <Loader />
    </>
  );
}
