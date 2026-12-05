import { TOUCH } from "@/lib/device";

/**
 * Gaming mode on a phone or tablet turns the page sideways. Browsers only
 * allow that in full screen, so we go full screen first. Safari (iPhone and
 * iPad) can't lock the screen: there, a hint asks you to turn it instead
 * (components/GamingTouch.tsx).
 */

/** Not in every DOM type list yet: only some browsers have `lock`. */
type Lockable = ScreenOrientation & { lock?: (orientation: "landscape") => Promise<void> };

/** True while gaming mode wants landscape. The async steps check it, in case we left meanwhile. */
let wanted = false;

/** Call it from a tap or a key press: full screen needs one. */
export async function turnLandscape(): Promise<void> {
  const orientation = screen.orientation as Lockable | undefined;
  if (!TOUCH || !orientation?.lock || document.fullscreenElement) return;
  wanted = true;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    if (wanted) await orientation.lock("landscape");
  } catch {
    // Not allowed here. The hint asks to turn the screen instead.
    wanted = false;
  }
  if (!wanted) leaveFullscreen();
}

export function leaveLandscape(): void {
  if (!wanted) return;
  wanted = false;
  screen.orientation.unlock();
  leaveFullscreen();
}

function leaveFullscreen(): void {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
