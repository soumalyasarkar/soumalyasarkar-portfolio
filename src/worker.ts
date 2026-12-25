import { onRequestPost } from "../functions/api/contact.ts";
import { listProjects } from "./projects.ts";

type Env = Parameters<typeof onRequestPost>[0]["env"];

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/projects") {
      if (request.method !== "GET") {
        return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
      }
      return listProjects();
    }
    if (pathname !== "/api/contact") {
      return new Response("Not found", { status: 404 });
    }
    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
    }
    return onRequestPost({ request, env });
  },
};
