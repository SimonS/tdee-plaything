import type { APIRoute } from "astro";
import type { Day } from "@bdt-types/bdt";

export function dayFilePaths<T>(days: Day<T>[]) {
  return days.map(({ day, entries }) => ({
    params: { day },
    props: { entries },
  }));
}

export const GET: APIRoute = ({ props }) => Response.json(props.entries);
