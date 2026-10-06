import { sceneSchema, type Scene } from "./schema";

/** Parses stored scene JSON defensively: invalid rows are skipped rather than breaking the page. */
export function parseScenes(rows: { data: unknown }[]): Scene[] {
  return rows.flatMap((r) => {
    const res = sceneSchema.safeParse(r.data);
    return res.success ? [res.data] : [];
  });
}
