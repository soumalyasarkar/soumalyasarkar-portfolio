import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { listProjects } from "../src/projects.ts";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

test("asks for published projects and builds cover URLs", async () => {
  let asked = "";
  globalThis.fetch = (async (url: string) => {
    asked = url;
    return Response.json([{ slug: "a", cover_path: "x.png" }, { slug: "b", cover_path: null }]);
  }) as typeof fetch;
  const rows = (await (await listProjects()).json()) as { cover_url: string | null }[];
  assert.match(asked, /published=eq\.true/);
  assert.match(rows[0].cover_url!, /\/public\/media\/x\.png$/);
  assert.equal(rows[1].cover_url, null);
});

test("returns 502 when Supabase fails", async () => {
  globalThis.fetch = (async () => new Response(null, { status: 500 })) as typeof fetch;
  assert.equal((await listProjects()).status, 502);
});
