import { useEffect, useRef } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { clearFocus, focusPoi, getFocus, type PoiId } from "./cameraFocus";
import { enterHover, leaveHover } from "./desk/hoverCursor";
import { isEgg } from "../lib/eggs";
import { findEgg } from "../store/eggs";

/**
 * Makes a scene object click-to-focus: the same camera move the palette's "Look
 * at" commands perform, triggered by clicking the thing itself.
 *
 * A hook rather than copy-pasted handlers, because getting this right involves
 * two details that are easy to omit in the second copy:
 *
 * 1. The hover refcount has to be released on UNMOUNT. These props come and go
 *    with the route, and R3F cannot fire `pointerout` for a node that no longer
 *    exists — so navigating away while the pointer sits on the phone would leak a
 *    count and leave the whole page stuck showing a pointer cursor. Tracking
 *    whether *this* object holds the hover and releasing exactly that is why
 *    `resetHover()` isn't used here: zeroing the global count would also discard a
 *    count belonging to some other object the pointer has already moved onto.
 *
 * 2. `pointerover` can fire more than once for one object, since the handlers sit
 *    on a group containing both the visible mesh and an invisible hit volume. The
 *    guard makes enter/leave idempotent, so the count can't drift upward.
 */
export function useFocusable(id: PoiId) {
  const holding = useRef(false);

  const release = () => {
    if (!holding.current) return;
    holding.current = false;
    leaveHover();
  };

  useEffect(() => release, []);

  return {
    onClick: (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      if (isEgg(id)) findEgg(id);
      // Clicking what you're already looking at goes back, so the object is its
      // own way out as well as its way in.
      if (getFocus()?.id === id) clearFocus();
      else focusPoi(id);
    },
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      if (holding.current) return;
      holding.current = true;
      enterHover();
    },
    onPointerOut: release,
  };
}
