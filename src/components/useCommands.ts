import { useMemo, useSyncExternalStore } from "react";
import { useNavigate } from "react-router";
import { CONTACT_EMAIL, experience } from "../data/experience";
import { SOURCE_URL } from "../data/links";
import { projects } from "../data/projects";
import { useI18n } from "../i18n/context";
import { LOCALES, LOCALE_LABELS, pick } from "../i18n/messages";
import { POIS, clearFocus, focusPoi } from "../scene/cameraFocus";
import { isThumbsUp, subscribeGesture, toggleThumbsUp } from "../scene/desk/gesture";
import { isLofiPlaying, subscribeLofi, toggleLofi } from "../scene/desk/lofi";
import { playTypingBurst } from "../scene/desk/typingSound";

export type Command = {
  id: string;
  /** Section heading in the list. */
  group: string;
  label: string;
  /** Second line — location, language name, that sort of thing. */
  detail?: string;
  /**
   * Extra text the matcher searches but never displays. This is what lets a
   * Japanese reader type "snow" and a Spanish reader type "teclado" and both
   * land on the snowboards and the keyboard.
   */
  keywords?: string;
  /** Returning false keeps the palette open — used by the audio toggles. */
  run: () => boolean | void;
};

/**
 * Every command in the palette, rebuilt when the locale changes so the labels
 * and the search text are both in the reader's language.
 */
export function useCommands(): Command[] {
  const { t, locale, setLocale } = useI18n();
  const navigate = useNavigate();
  // Subscribed, not just read: the palette stays open across a toggle, so the
  // label has to change under the cursor.
  const playing = useSyncExternalStore(subscribeLofi, isLofiPlaying, () => false);
  const thumbsUp = useSyncExternalStore(subscribeGesture, isThumbsUp, () => false);

  return useMemo(() => {
    const commands: Command[] = [
      {
        id: "go:home",
        group: t("palette.group.go"),
        label: t("cmd.home"),
        keywords: "home inicio ホーム experience work",
        run: () => void navigate("/"),
      },
      ...experience.map((post) => ({
        id: `go:${post.slug}`,
        group: t("palette.group.go"),
        label: post.company,
        detail: `${pick(post.city, locale)}${t("exp.separator")}${pick(post.country, locale)}`,
        keywords: `${post.slug} ${post.city.en} ${post.country.en} ${pick(post.city, locale)} ${pick(post.country, locale)}`,
        run: () => void navigate(`/work/${post.slug}`),
      })),
      ...projects.map((project) => ({
        id: `go:${project.slug}`,
        group: t("palette.group.go"),
        label: project.name,
        detail: pick(project.kind, locale),
        keywords: `${project.slug} project proyecto 個人開発 ${project.stack.join(" ")}`,
        run: () => void navigate(`/projects/${project.slug}`),
      })),
      {
        id: "go:about",
        group: t("palette.group.go"),
        label: t("nav.about"),
        keywords: "about profile sobre プロフィール bio",
        run: () => void navigate("/about"),
      },
      {
        id: "go:contact",
        group: t("palette.group.go"),
        label: t("cmd.contact"),
        detail: CONTACT_EMAIL,
        keywords: "contact email mail correo メール",
        run: () => {
          window.location.href = `mailto:${CONTACT_EMAIL}`;
        },
      },
      {
        id: "go:source",
        group: t("palette.group.go"),
        label: t("cmd.source"),
        detail: "github.com",
        keywords: "source code github repo repository código fuente ソースコード コード",
        run: () => void window.open(SOURCE_URL, "_blank", "noopener,noreferrer"),
      },

      // `hidden` points are left out on purpose — they're the easter eggs, found
      // by clicking the object in the scene rather than by reading a list.
      ...POIS.filter((point) => !point.hidden).map((point) => ({
        id: `look:${point.id}`,
        group: t("palette.group.look"),
        label: t(`poi.${point.id}`),
        keywords: LOOK_KEYWORDS[point.id],
        run: () => focusPoi(point.id),
      })),
      {
        id: "look:reset",
        group: t("palette.group.look"),
        label: t("cmd.reset"),
        keywords: "reset back room wide salir volver 戻る",
        run: () => clearFocus(),
      },

      {
        id: "play:lofi",
        group: t("palette.group.play"),
        // Describes what the command will DO, not what is happening now.
        label: playing ? t("cmd.lofi.pause") : t("cmd.lofi.play"),
        keywords: "lofi music audio musica música 音楽 beats",
        run: () => {
          toggleLofi();
          // Stays open: the point is to hear it, and reopening the palette to
          // stop it again would be a worse toggle.
          return false;
        },
      },
      {
        id: "play:thumbsup",
        group: t("palette.group.play"),
        label: thumbsUp ? t("cmd.thumbsdown") : t("cmd.thumbsup"),
        keywords: "thumbs up hand wave gesture pulgar mano サムズアップ 親指 手",
        run: () => {
          toggleThumbsUp();
          return false;
        },
      },
      {
        id: "play:typing",
        group: t("palette.group.play"),
        label: t("cmd.typing"),
        keywords: "type keyboard sound teclas typing タイピング",
        run: () => {
          playTypingBurst();
          return false;
        },
      },

      ...LOCALES.filter((code) => code !== locale).map((code) => ({
        id: `lang:${code}`,
        group: t("palette.group.lang"),
        label: LOCALE_LABELS[code],
        keywords: `${code} language idioma 言語 ${LOCALE_LABELS[code]}`,
        run: () => setLocale(code),
      })),
    ];

    return commands;
  }, [t, locale, setLocale, navigate, playing, thumbsUp]);
}

/**
 * Search terms for the scene points, in all three languages plus the words
 * people actually type. Kept out of the dictionaries because they are never
 * displayed — putting them in `messages.ts` would imply they need translating as
 * prose, when what they need is to be a bag of synonyms.
 */
const LOOK_KEYWORDS: Record<string, string> = {
  screen: "screen monitor code ultrawide pantalla モニター 画面 コード",
  keyboard: "keyboard hands typing teclado manos キーボード 手",
  sign: "neon sign led letrero ネオン 看板",
  shelf: "bookshelf books figures helmet libros estanteria 本棚 本 フィギュア",
  keyboards: "mechanical keyboards controllers gaming teclados mecanicos 自作 キーボード コントローラー",
  snowboards: "snowboard snow boards nieve tabla スノーボード 雪",
  pc: "pc tower gaming rig computer ordenador torre ゲーミング パソコン",
};
