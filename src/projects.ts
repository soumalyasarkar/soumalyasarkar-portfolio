import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "../public/config.js";

const COLUMNS = "slug,title,category,summary,body,cover_path,repo_url,live_url";

export async function listProjects(): Promise<Response> {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/projects?select=${COLUMNS}&published=eq.true&order=sort_order,created_at.desc`,
      { headers: { apikey: SUPABASE_PUBLISHABLE_KEY } },
    );
    if (!response.ok) throw new Error(`Supabase ${response.status}`);
    const rows = (await response.json()) as { cover_path: string | null }[];
    return Response.json(
      rows.map(({ cover_path, ...project }) => ({
        ...project,
        cover_url: cover_path ? `${SUPABASE_URL}/storage/v1/object/public/media/${cover_path}` : null,
      })),
    );
  } catch (error) {
    console.error("projects failed", error);
    return Response.json({ ok: false, error: "Service unavailable" }, { status: 502 });
  }
}
