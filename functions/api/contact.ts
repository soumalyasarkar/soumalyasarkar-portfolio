interface Env {
  SUPABASE_URL: string;
  SUPABASE_SECRET_KEY: string;
  TURNSTILE_SECRET_KEY: string;
}

const reply = (status: number, error?: string) =>
  Response.json(error ? { ok: false, error } : { ok: true }, { status });

const handle = async ({ request, env }: { request: Request; env: Env }) => {
  let data: Record<string, unknown>;
  try {
    data = (await request.json()) ?? {};
  } catch {
    return reply(400, "Invalid JSON");
  }

  const field = (key: string) => (typeof data[key] === "string" ? (data[key] as string).trim() : "");
  const name = field("name");
  const email = field("email");
  const message = field("message");
  const token = field("token");

  if (!name || name.length > 100) return reply(400, "Invalid name");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return reply(400, "Invalid email");
  if (!message || message.length > 5000) return reply(400, "Invalid message");
  if (!token) return reply(400, "Missing verification");

  const check = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token }),
  });
  const result = (await check.json()) as { success: boolean };
  if (!result.success) return reply(403, "Verification failed");

  const saved = await fetch(`${env.SUPABASE_URL}/rest/v1/contact_messages`, {
    method: "POST",
    headers: {
      apikey: env.SUPABASE_SECRET_KEY,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({ name, email, message }),
  });
  return saved.ok ? reply(200) : reply(502, "Could not save message");
};

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  try {
    return await handle(context);
  } catch (error) {
    console.error("contact failed", error);
    return reply(502, "Service unavailable");
  }
};
