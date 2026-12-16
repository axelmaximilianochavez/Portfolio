import { CONTACT_PATH, HONEYPOT, isEmail, MAX_LENGTH } from "../src/data/contactForm.ts";
import { CONTACT_EMAIL } from "../src/data/experience.ts";

interface Env {
  EMAIL: SendEmail;
  LIMITER: RateLimit;
}

/** The sender must be on a domain set up in Cloudflare Email. */
const SENDER = { name: "Portfolio", email: "contact@axelchavez.com" };

const reply = (status: number) => new Response(null, { status });

/** Emails one contact form message to Axel. */
async function contact(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return reply(405);
  // Only the form on this site may post here.
  if (request.headers.get("Origin") !== new URL(request.url).origin) return reply(403);

  const visitor = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (!(await env.LIMITER.limit({ key: visitor })).success) return reply(429);

  const form = await request.formData().catch(() => null);
  if (!form) return reply(400);
  // Tell bots it worked, so they don't try again.
  if (form.get(HONEYPOT)) return reply(204);

  const read = (field: keyof typeof MAX_LENGTH) => {
    const value = form.get(field);
    // Forms send line breaks as two characters; count them as one, like the page does.
    const text = typeof value === "string" ? value.replaceAll("\r\n", "\n").trim() : "";
    return text.length <= MAX_LENGTH[field] ? text : "";
  };
  // One line only: the name goes into the subject.
  const name = read("name").replace(/\s+/g, " ");
  const email = read("email");
  const message = read("message");
  if (!name || !isEmail(email) || !message) return reply(400);

  try {
    await env.EMAIL.send({
      from: SENDER,
      to: CONTACT_EMAIL,
      replyTo: email,
      subject: `Portfolio message from ${name}`,
      text: `${message}\n\n${name}\n${email}`,
    });
    return reply(204);
  } catch (error) {
    console.error("Contact email failed:", error);
    return reply(502);
  }
}

export default {
  fetch(request, env) {
    const { pathname } = new URL(request.url);
    return pathname === CONTACT_PATH ? contact(request, env) : reply(404);
  },
} satisfies ExportedHandler<Env>;
