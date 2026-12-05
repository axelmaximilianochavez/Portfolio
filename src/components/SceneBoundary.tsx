import { Component, type ReactNode } from "react";
import { markSceneShown } from "@/store/scene";
import { ScenePoster } from "./ScenePoster";

/**
 * Shows the still poster if the 3D scene fails to load (for example a
 * network error while fetching its code), instead of breaking the page.
 */
export class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  // The poster is on screen now, so the loading skeleton can go.
  componentDidCatch() {
    markSceneShown();
  }

  render() {
    return this.state.failed ? <ScenePoster /> : this.props.children;
  }
}
