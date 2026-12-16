/** What the contact form and the Worker that receives it must agree on. */

export const CONTACT_PATH = "/api/contact";

/** Hidden field that only bots fill in. */
export const HONEYPOT = "bot-field";

/** Longest text accepted in each field. */
export const MAX_LENGTH = { name: 100, email: 254, message: 5000 };

/**
 * Loose on purpose: something@something.tld and no further opinions. Strict email
 * regexes reject valid addresses, and the real check is whether the reply arrives.
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isEmail = (value: string) => EMAIL.test(value);
