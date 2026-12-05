import { useState, useSyncExternalStore, type PointerEvent } from "react";
import { useI18n } from "@/i18n/context";
import type { TranslationKey } from "@/i18n/messages";
import { getCartridge, getGamingVersion, pressGameKey, subscribeGaming } from "@/scene/desk/gaming";

/**
 * White buttons to play on a phone or tablet: ← and → bottom-left, jump (↑)
 * bottom-right. Each sends the game the same key the keyboard would. Only while
 * a game runs. Loaded with the game code, not with the page (see GamingTouch).
 */
export function GameButtons() {
  useSyncExternalStore(subscribeGaming, getGamingVersion);
  if (!getCartridge()) return null;

  return (
    <div className="game-buttons">
      <div className="game-buttons__pad">
        <GameButton gameKey="ArrowLeft" label="game.left" arrow="M19 12H5M11 6l-6 6 6 6" />
        <GameButton gameKey="ArrowRight" label="game.right" arrow="M5 12h14M13 6l6 6-6 6" />
      </div>
      <GameButton gameKey=" " label="game.jump" arrow="M12 19V5M6 11l6-6 6 6" big />
    </div>
  );
}

type Props = { gameKey: string; label: TranslationKey; arrow: string; big?: boolean };

function GameButton({ gameKey, label, arrow, big = false }: Props) {
  const { t } = useI18n();
  const [down, setDown] = useState(false);

  const press = (isDown: boolean) => (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    // gaming.ts lets go of jump on any pointerup on the window. Letting go of
    // ← must not stop a jump that is still held.
    event.stopPropagation();
    if (isDown) event.currentTarget.setPointerCapture(event.pointerId);
    setDown(isDown);
    pressGameKey(gameKey, isDown);
  };

  return (
    <button
      type="button"
      className={big ? "game-button game-button--big" : "game-button"}
      data-down={down}
      aria-label={t(label)}
      tabIndex={-1}
      onPointerDown={press(true)}
      onPointerUp={press(false)}
      onPointerCancel={press(false)}
      onContextMenu={(event) => event.preventDefault()}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={arrow} />
      </svg>
    </button>
  );
}
