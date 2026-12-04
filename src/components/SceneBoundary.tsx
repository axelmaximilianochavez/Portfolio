import { Component, type ReactNode } from "react";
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

  render() {
    return this.state.failed ? <ScenePoster /> : this.props.children;
  }
}
