import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/context";
import { cheer } from "../scene/desk/gesture";

/**
 * Confirmation, which TAKES FOCUS when it appears.
 *
 * Submitting replaces the form — including the button that had focus — so without
 * this, focus falls back to the document body: a keyboard or screen-reader user is
 * left with no position and no announcement of what just happened. `tabIndex={-1}`
 * makes it focusable programmatically without adding it to the tab order.
 */
function Sent({ message }: { message: string }) {
  const node = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    node.current?.focus();
  }, []);

  return (
    <p className="form__done" role="status" tabIndex={-1} ref={node}>
      {message}
    </p>
  );
}

/**
 * Three-field contact form, posted to Netlify Forms.
 *
 * HOW THIS REACHES NETLIFY, since it isn't obvious:
 *
 * Netlify discovers forms by parsing the DEPLOYED HTML at build time. This form is
 * rendered by React at runtime, so Netlify never sees it and posts would 404. The
 * fix is the hidden twin in index.html — same form name, same field names — which
 * exists purely to be found by that parser. Submissions from here are then accepted
 * because they carry a matching `form-name`.
 *
 * Sent with `fetch` rather than a native submit, so the page doesn't navigate and
 * the result can be shown inline. That also means the request is governed by the
 * CSP's `connect-src 'self'`, which allows it.
 *
 * Accessibility decisions worth stating, because each is a common mistake:
 *
 *  - Real `<label>` elements. A placeholder is not a label; it disappears the moment
 *    someone starts typing, which is exactly when they need it.
 *  - Validation on BLUR, not per keystroke. Telling someone their email is invalid
 *    while they're still on the third character is noise.
 *  - The submit button is never disabled. A disabled button can't be focused, so a
 *    screen-reader user gets silence instead of a reason; the busy state is
 *    announced instead and re-entry is guarded in the handler.
 *  - Errors are tied to their input with `aria-describedby`, and the first invalid
 *    field takes focus on a failed submit.
 */

type Status = "idle" | "sending" | "sent" | "failed";
type Field = "name" | "email" | "message";
type Errors = Partial<Record<Field, string>>;

/**
 * Loose on purpose: something@something.tld and no further opinions. Strict email
 * regexes reject valid addresses, and the real check is whether the reply arrives.
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactForm() {
  const { t } = useI18n();
  const [status, setStatus] = useState<Status>("idle");
  const [values, setValues] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const form = useRef<HTMLFormElement>(null);

  const validate = (next = values): Errors => {
    const found: Errors = {};
    if (!next.name.trim()) found.name = t("form.required");
    if (!next.email.trim()) found.email = t("form.required");
    else if (!EMAIL.test(next.email.trim())) found.email = t("form.badEmail");
    if (!next.message.trim()) found.message = t("form.required");
    return found;
  };

  const update = (field: Field, value: string) => {
    const next = { ...values, [field]: value };
    setValues(next);
    // Only clear errors while typing — never introduce them mid-word.
    if (errors[field]) setErrors(validate(next));
  };

  const blur = (field: Field) => {
    setTouched((was) => ({ ...was, [field]: true }));
    const found = validate();
    setErrors((was) => ({ ...was, [field]: found[field] }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (status === "sending") return;

    const found = validate();
    setErrors(found);
    setTouched({ name: true, email: true, message: true });

    const firstBad = (["name", "email", "message"] as const).find((f) => found[f]);
    if (firstBad) {
      form.current?.querySelector<HTMLElement>(`[name="${firstBad}"]`)?.focus();
      return;
    }

    setStatus("sending");
    try {
      const body = new URLSearchParams({ "form-name": "contact", ...values });
      const response = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });
      if (!response.ok) throw new Error(String(response.status));
      setStatus("sent");
      // The developer at the desk says thanks.
      cheer();
      setValues({ name: "", email: "", message: "" });
      setTouched({});
    } catch {
      // Failing loudly matters here: a dropped message is invisible to the sender,
      // so the fallback is to point them at the address that always works.
      setStatus("failed");
    }
  };

  if (status === "sent") return <Sent message={t("form.sent")} />;

  const field = (name: Field, label: string, multiline = false) => {
    const invalid = touched[name] && Boolean(errors[name]);
    const props = {
      id: `contact-${name}`,
      name,
      value: values[name],
      onChange: (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => update(name, event.target.value),
      onBlur: () => blur(name),
      "aria-invalid": invalid,
      "aria-describedby": invalid ? `contact-${name}-error` : undefined,
      className: "field__input",
    };

    return (
      <p className="field">
        <label className="field__label" htmlFor={`contact-${name}`}>
          {label}
        </label>
        {multiline ? (
          <textarea {...props} rows={5} />
        ) : (
          <input {...props} type={name === "email" ? "email" : "text"} autoComplete={name} />
        )}
        {invalid && (
          <span className="field__error" id={`contact-${name}-error`}>
            {errors[name]}
          </span>
        )}
      </p>
    );
  };

  return (
    <form ref={form} className="form" onSubmit={submit} noValidate>
      {/* Netlify needs this to route the submission; it also has to be present in
          the static twin in index.html. */}
      <input type="hidden" name="form-name" value="contact" />

      {/*
        Honeypot. Bots fill every field they find, so a field humans never see is a
        near-free spam filter — and far kinder than a CAPTCHA, which taxes exactly
        the people you want to hear from. Hidden from assistive tech and skipped by
        the tab order, or it would be a trap rather than a trap for bots.
      */}
      <p className="form__honeypot" aria-hidden="true">
        <label>
          Do not fill this in
          <input name="bot-field" tabIndex={-1} autoComplete="off" />
        </label>
      </p>

      {field("name", t("form.name"))}
      {field("email", t("form.email"))}
      {field("message", t("form.message"), true)}

      <button type="submit" className="form__submit" aria-busy={status === "sending"}>
        {status === "sending" ? t("form.sending") : t("form.send")}
      </button>

      {/* Live region so the outcome is announced, not only shown. */}
      <p className="form__status" role="status" aria-live="polite">
        {status === "failed" ? t("form.failed") : ""}
      </p>
    </form>
  );
}
