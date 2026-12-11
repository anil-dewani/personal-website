const CONTACT_TO = "contact@anildewani.com";
const CONTACT_ACTION = "contact";
const LIMITS = { name: 100, email: 254, message: 5000 };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/contact") {
      if (request.method !== "POST") {
        return json({ ok: false, error: "Method not allowed." }, 405);
      }
      return handleContact(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};

async function handleContact(request, env) {
  if (!env.TURNSTILE_SECRET_KEY) {
    console.error("contact form: TURNSTILE_SECRET_KEY is not configured");
    return json({ ok: false, error: "The contact form is not configured yet." }, 503);
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 20_000) {
    return json({ ok: false, error: "Message is too large." }, 413);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }

  // Honeypot: real visitors never see or fill this field.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return json({ ok: true });
  }

  const name = cleanLine(body.name);
  const email = cleanLine(body.email);
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const token = typeof body.turnstileToken === "string" ? body.turnstileToken.trim() : "";

  if (!name || !email || !message) {
    return json({ ok: false, error: "Please fill in your name, email, and message." }, 400);
  }
  if (name.length > LIMITS.name || email.length > LIMITS.email || message.length > LIMITS.message) {
    return json({ ok: false, error: "One of the fields is too long." }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ ok: false, error: "Please enter a valid email address." }, 400);
  }
  if (!token || token.length > 2048) {
    return json({ ok: false, error: "Please complete the Turnstile verification." }, 403);
  }

  const verification = await verifyTurnstile(token, env, request);
  if (!verification.ok) {
    return json({ ok: false, error: "Verification failed. Please refresh and try again." }, 403);
  }

  try {
    const result = await env.EMAIL.send({
      to: CONTACT_TO,
      from: {
        email: env.MAIL_FROM || "website@anildewani.com",
        name: "Anil Dewani Website",
      },
      replyTo: email,
      subject: `Website contact from ${name.replace(/[\r\n]+/g, " ")}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
      html: `<p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>`,
    });

    console.log("contact form: email sent", result.messageId);
    return json({ ok: true });
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
    const messageText = error instanceof Error ? error.message : String(error);
    console.error("contact form: email failed", code, messageText);
    return json(
      {
        ok: false,
        error: emailErrorMessage(code),
      },
      500,
    );
  }
}

function emailErrorMessage(code) {
  switch (code) {
    case "E_SENDER_DOMAIN_NOT_AVAILABLE":
    case "E_SENDER_DOMAIN_NOT_CONFIGURED":
      return "Email sending is not configured for anildewani.com yet. Please email contact@anildewani.com directly for now.";
    case "E_SENDER_NOT_VERIFIED":
      return "The sender address is not allowed by the email binding. Please email contact@anildewani.com directly for now.";
    case "E_RECIPIENT_NOT_ALLOWED":
    case "E_RECIPIENT_PLAN_RESTRICTED":
      return "The contact inbox is not verified for email delivery yet. Please email contact@anildewani.com directly for now.";
    case "E_EMAIL_SENDING_NOT_READY":
      return "Email delivery is still being configured. Please try again shortly.";
    case "E_RATE_LIMIT_EXCEEDED":
    case "E_DAILY_LIMIT_EXCEEDED":
      return "Too many messages right now. Please try again later.";
    default:
      return "Could not send your message right now. Please email contact@anildewani.com directly.";
  }
}

async function verifyTurnstile(token, env, request) {
  const expectedHostnames = (env.TURNSTILE_HOSTNAMES || "")
    .split(",")
    .map((hostname) => hostname.trim())
    .filter(Boolean);

  if (expectedHostnames.length === 0) {
    console.error("contact form: TURNSTILE_HOSTNAMES is not configured");
    return { ok: false };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  let result;

  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET_KEY,
        response: token,
        remoteip: request.headers.get("CF-Connecting-IP") || "",
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      console.error("contact form: siteverify returned", response.status);
      return { ok: false };
    }
    result = await response.json();
  } catch (error) {
    console.error("contact form: siteverify failed", error);
    return { ok: false };
  } finally {
    clearTimeout(timeout);
  }

  if (!result.success || result.action !== CONTACT_ACTION) {
    return { ok: false };
  }

  const hostname = result.hostname || "";
  const isPreview = /^pr-\d+-personal-website\.[a-z0-9-]+\.workers\.dev$/.test(hostname);
  return { ok: expectedHostnames.includes(hostname) || isPreview };
}

function cleanLine(value) {
  return typeof value === "string" ? value.replace(/[\r\n]+/g, " ").trim() : "";
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
