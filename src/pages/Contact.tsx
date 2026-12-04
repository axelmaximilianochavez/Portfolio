import { useEffect, useRef, useState } from "react";
import { ContactForm } from "../components/ContactForm";
import { CONTACT_EMAIL } from "../data/experience";
import { profiles } from "../data/links";
import { useI18n } from "../i18n/context";

/**
 * Contact page.
 *
 * The address is in plain text and comes FIRST, above the form. That ordering is
 * deliberate: a form-only contact page loses everyone who wants to write from their
 * own client — to keep a record, to attach a job description, to cc a colleague —
 * and recruiters in particular are copy-pasting into an applicant tracking system,
 * not typing into a box. The form is the convenience; the address is the guarantee.
 */
export default function Contact() {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef(0);

  // Clearing the timer on unmount: navigating away within the two seconds would
  // otherwise set state on a component that no longer exists.
  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  /** Only offered when the API exists: clipboard access needs a secure context. */
  const canCopy =
    typeof navigator !== "undefined" && Boolean(navigator.clipboard?.writeText);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      window.clearTimeout(resetTimer.current);
      resetTimer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Denied clipboard permission isn't worth surfacing — the address is right
      // there to select by hand.
    }
  };

  return (
    <article className="detail">
      <h1 className="detail__title">{t("contact.title")}</h1>

      <p className="prose">{t("contact.intro")}</p>
      <p className="prose contact__reply">{t("contact.reply")}</p>

      <div className="contact__direct">
        <a className="contact__email" href={`mailto:${CONTACT_EMAIL}`}>
          {CONTACT_EMAIL}
        </a>
        {canCopy && (
          <button type="button" className="contact__copy" onClick={copy}>
            {/* aria-live so the confirmation is announced, since the only other
                feedback is the label changing. */}
            <span aria-live="polite">{copied ? t("contact.copied") : t("contact.copy")}</span>
          </button>
        )}
      </div>

      <p className="contact__meta">
        {profiles.map((profile) => (
          <a
            key={profile.href}
            className="link"
            href={profile.href}
            target="_blank"
            rel="me noopener noreferrer"
          >
            {profile.label}
          </a>
        ))}
        <span className="contact__where">{t("contact.location")}</span>
      </p>

      <h2 className="contact__heading">{t("contact.or")}</h2>
      <ContactForm />
    </article>
  );
}
