import { describe, expect, it } from "vitest";
import { frameAt, positionAt, sceneOffsets, totalDuration } from "@/modules/simulation/engine";
import { sceneSchema } from "@/modules/simulation/schema";
import { TEMPLATE_KEYS, buildTemplateScenes } from "@/modules/simulation/templates";

describe("simulation engine", () => {
  it("interpolates between waypoints", () => {
    const track = { entityId: "a", keyframes: [{ t: 1000, x: 100, y: 0 }] };
    expect(positionAt({ x: 0, y: 0 }, track, 0)).toEqual({ x: 0, y: 0 });
    expect(positionAt({ x: 0, y: 0 }, track, 5000)).toEqual({ x: 100, y: 0 });
    const mid = positionAt({ x: 0, y: 0 }, track, 500);
    expect(mid.x).toBeGreaterThan(0);
    expect(mid.x).toBeLessThan(100);
  });

  it("returns static position without a track", () => {
    expect(positionAt({ x: 10, y: 20 }, undefined, 999)).toEqual({ x: 10, y: 20 });
  });

  it.each(TEMPLATE_KEYS)("template %s builds valid scenes", (key) => {
    const scenes = buildTemplateScenes(key, 14);
    expect(scenes.length).toBeGreaterThan(0);
    for (const s of scenes) expect(sceneSchema.safeParse(s).success).toBe(true);
    const offsets = sceneOffsets(scenes);
    expect(offsets[0]).toBe(0);
    expect(totalDuration(scenes)).toBeGreaterThan(0);
    expect(frameAt(scenes, 0)?.sceneIndex).toBe(0);
  });

  it("frameAt returns null for no scenes", () => {
    expect(frameAt([], 0)).toBeNull();
  });
});
