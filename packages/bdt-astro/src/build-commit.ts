import type { APIRoute } from "astro";

export const GET: APIRoute = () =>
  Response.json({ commit: process.env.COMMIT_REF ?? null });
