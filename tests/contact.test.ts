import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { onRequestPost } from "../functions/api/contact.ts";

const env = { SUPABASE_URL: "https://db.test", SUPABASE_SECRET_KEY: "s", TURNSTILE_SECRET_KEY: "t" };
const valid = { name: "A", email: "a@example.com", message: "Hi", token: "ok" };
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

function mock(human: boolean, dbStatus = 201) {
  const calls: string[] = [];
  globalThis.fetch = (async (url: string) => {
    calls.push(url);
    return url.includes("siteverify")
      ? Response.json({ success: human })
      : new Response(null, { status: dbStatus });
  }) as typeof fetch;
  return calls;
}

const send = (body: unknown) =>
  onRequestPost({
    env,
    request: new Request("https://site.test/api/contact", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  });

test("saves a valid message", async () => {
  const calls = mock(true);
  assert.equal((await send(valid)).status, 200);
  assert.equal(calls.length, 2);
});

test("rejects bad input without calling anything", async () => {
  const calls = mock(true);
  for (const body of ["nope", "null", { ...valid, email: "x" }, { ...valid, token: "" }]) {
    assert.equal((await send(body)).status, 400);
  }
  assert.equal(calls.length, 0);
});

test("does not save when verification fails", async () => {
  const calls = mock(false);
  assert.equal((await send(valid)).status, 403);
  assert.equal(calls.length, 1);
});

test("returns 502 when the database fails", async () => {
  mock(true, 500);
  assert.equal((await send(valid)).status, 502);
});

test("returns 502 when the network fails", async () => {
  globalThis.fetch = (async () => { throw new Error("offline"); }) as typeof fetch;
  assert.equal((await send(valid)).status, 502);
});
