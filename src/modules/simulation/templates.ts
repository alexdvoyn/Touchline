import type { Entity, Scene, Track } from "./schema";

/**
 * Reusable drill layouts. Used by the studio ("Load template"), the seed script and the
 * AI service (which picks a template per block instead of inventing raw coordinates).
 */

export type TemplateKey =
  | "warmup"
  | "rondo"
  | "pressing"
  | "buildup"
  | "finishing"
  | "transition"
  | "setpiece"
  | "conditioned";

export const TEMPLATE_LABELS: Record<TemplateKey, string> = {
  warmup: "Dynamic warm-up",
  rondo: "Rondo / possession",
  pressing: "Pressing triggers",
  buildup: "Build-up vs press",
  finishing: "Finishing circuit",
  transition: "Transition game",
  setpiece: "Set-piece routine",
  conditioned: "Conditioned game",
};

const id = (p: string, n: number | string) => `${p}${n}`;

function player(i: number, side: "home" | "away", x: number, y: number, label?: string): Entity {
  return { id: id(side === "home" ? "h" : "a", i), kind: "player", side, label: label ?? String(i), x, y };
}
const cone = (i: number, x: number, y: number): Entity => ({ id: id("c", i), kind: "cone", side: "neutral", x, y });
const ball = (x: number, y: number): Entity => ({ id: "ball", kind: "ball", side: "neutral", x, y });
const goal = (i: number, x: number, y: number, mini = false): Entity => ({
  id: id("g", i), kind: mini ? "minigoal" : "goal", side: "neutral", x, y,
});
const zone = (i: number, x: number, y: number, w: number, h: number, label: string): Entity => ({
  id: id("z", i), kind: "zone", side: "neutral", x, y, w, h, label,
});
const track = (entityId: string, pts: [number, number, number][]): Track => ({
  entityId,
  keyframes: pts.map(([t, x, y]) => ({ t, x, y })),
});

function base(key: string, name: string, caption: string, pitch: Scene["pitch"], entities: Entity[], tracks: Track[], durationMs = 6000, arrows: Scene["arrows"] = []): Scene {
  return { id: `${key}-${name.toLowerCase().replace(/\W+/g, "-")}`, name, caption, pitch, durationMs, transition: "fade", entities, tracks, arrows };
}

export function buildTemplateScenes(key: TemplateKey, playerCount = 12): Scene[] {
  const n = Math.max(6, Math.min(playerCount, 22));
  switch (key) {
    case "warmup": {
      const ents = [cone(1, 15, 20), cone(2, 15, 80), cone(3, 85, 20), cone(4, 85, 80), ...[1, 2, 3, 4].map((i) => player(i, "home", 20 + i * 4, 28 + i * 10)), ball(50, 50)];
      const tracks = [1, 2, 3, 4].map((i) => track(id("h", i), [[2500, 80, 28 + i * 10], [5000, 20 + i * 4, 28 + i * 10]]));
      return [base(key, "Activation", "Light jog across the box, then dynamic stretches at the cones.", "small", ents, tracks, 5500)];
    }
    case "rondo": {
      const outer = [[20, 25], [50, 15], [80, 25], [85, 55], [60, 85], [30, 80], [15, 55]].slice(0, Math.min(7, Math.max(5, Math.floor(n / 2) + 1)));
      const ents: Entity[] = [
        zone(1, 10, 10, 80, 80, "Rondo grid"),
        ...outer.map(([x, y], i) => player(i + 1, "home", x, y)),
        player(1, "away", 50, 45, "D1"), player(2, "away", 45, 58, "D2"),
        ball(outer[0][0], outer[0][1]),
      ];
      return [
        base(key, "Rondo: ball circulation", "Keep the ball moving on two touches. Defenders win it = swap.", "small", ents, [
          track("ball", [[1200, outer[1][0], outer[1][1]], [2400, outer[2][0], outer[2][1]], [3600, outer[4][0], outer[4][1]], [4800, outer[0][0], outer[0][1]]]),
          track("a1", [[1200, 48, 35], [2400, 62, 40], [3600, 60, 70], [4800, 40, 50]]),
          track("a2", [[1200, 40, 45], [2400, 55, 50], [3600, 55, 72], [4800, 35, 58]]),
        ], 5500),
      ];
    }
    case "pressing": {
      const home = [[30, 50], [45, 25], [45, 75], [60, 38], [60, 62], [72, 50]];
      const away = [[10, 50], [18, 25], [18, 75], [30, 38], [30, 62], [38, 50]];
      const s1 = [
        zone(1, 0, 0, 50, 100, "Press zone"),
        goal(1, 99, 50), goal(2, 1, 50),
        ...home.map(([x, y], i) => player(i + 1, "home", x, y)),
        ...away.map(([x, y], i) => player(i + 1, "away", x, y)),
        ball(away[0][0] + 3, away[0][1]),
      ];
      const t1 = [
        track("ball", [[1500, 18, 28], [3000, 20, 28]]),
        track("h2", [[1500, 22, 30], [3000, 20, 30]]),
        track("h4", [[1500, 28, 36], [3000, 24, 34]]),
        track("h1", [[1500, 36, 44], [3000, 30, 44]]),
        track("h5", [[1500, 34, 62], [3000, 30, 58]]),
      ];
      const s2 = s1.map((e) => ({ ...e }));
      const t2 = [
        track("ball", [[1200, 30, 38], [2500, 45, 55]]),
        track("h2", [[1200, 26, 32], [2500, 30, 40]]),
        track("h4", [[1200, 30, 38]]),
        track("h1", [[1200, 32, 48], [2500, 40, 52]]),
      ];
      return [
        base(key, "Trigger: pass to full-back", "Wide pass is the trigger. Nearest forward curves the run, others squeeze.", "half", s1, t1, 4500, [
          { id: "ar1", kind: "run", from: { x: 45, y: 25 }, to: { x: 22, y: 30 } },
        ]),
        base(key, "Win it and attack", "Ball won in the middle third: switch to attack immediately.", "half", s2, t2, 4000),
      ];
    }
    case "buildup": {
      const home = [[8, 50], [22, 20], [22, 40], [22, 60], [22, 80], [40, 35], [40, 65]];
      const away = [[45, 30], [45, 50], [45, 70], [60, 40], [60, 60]];
      const ents = [
        goal(1, 1, 50), goal(2, 99, 50),
        ...home.map(([x, y], i) => player(i + 1, "home", x, y, i === 0 ? "GK" : undefined)),
        ...away.map(([x, y], i) => player(i + 1, "away", x, y)),
        ball(10, 50),
      ];
      return [
        base(key, "Play through the first line", "GK starts, 2nd phase: break the first press via the pivot.", "half", ents, [
          track("ball", [[1200, 22, 40], [2400, 40, 35], [3600, 62, 50]]),
          track("h6", [[2400, 42, 35], [4000, 55, 40]]),
          track("h7", [[3000, 55, 68], [4500, 70, 60]]),
        ], 5000),
      ];
    }
    case "finishing": {
      const ents = [
        goal(1, 99, 50),
        zone(1, 70, 25, 28, 50, "Finishing zone"),
        cone(1, 40, 20), cone(2, 40, 80),
        player(1, "home", 35, 35), player(2, "home", 35, 65), player(3, "home", 20, 50),
        player(1, "away", 92, 50, "GK"),
        ball(20, 50),
      ];
      return [
        base(key, "Combination + finish", "Third-man combination, finish first time across the keeper.", "half", ents, [
          track("ball", [[1200, 35, 35], [2300, 55, 62], [3200, 78, 52], [3800, 97, 46]]),
          track("h1", [[2000, 55, 30]]),
          track("h2", [[2300, 55, 62]]),
          track("h3", [[3000, 75, 52]]),
        ], 4500),
        base(key, "Mirror on the left", "Same pattern, other side. Rotate groups after each rep.", "half", ents.map((e) => ({ ...e, y: e.id === "ball" || e.kind === "player" ? 100 - e.y : e.y })), [], 3000),
      ];
    }
    case "transition": {
      const ents = [
        goal(1, 1, 50), goal(2, 99, 50),
        zone(1, 33, 0, 34, 100, "Transition zone"),
        ...[[20, 30], [20, 70], [40, 50], [50, 25]].map(([x, y], i) => player(i + 1, "home", x, y)),
        ...[[60, 30], [60, 70], [70, 50]].map(([x, y], i) => player(i + 1, "away", x, y)),
        ball(40, 50),
      ];
      return [
        base(key, "Win it — go", "On turnover, 3 seconds to shoot or play forward. Opponents retreat immediately.", "full", ents, [
          track("ball", [[1500, 70, 50], [3000, 85, 40], [4000, 98, 50]]),
          track("h4", [[2000, 80, 40]]),
        ], 5000),
      ];
    }
    case "setpiece": {
      const ents = [
        goal(1, 99, 50), zone(1, 82, 28, 17, 44, "Box"),
        player(1, "home", 98, 0, "Cnr"), player(2, "home", 78, 40), player(3, "home", 78, 60), player(4, "home", 72, 50),
        player(1, "away", 90, 45), player(2, "away", 90, 55), player(3, "away", 94, 50, "GK"),
        ball(98, 2),
      ];
      return [
        base(key, "Corner: near-post flick", "Decoy run at the front, flick on to the back post.", "half", ents, [
          track("ball", [[1500, 92, 42], [2400, 90, 55]]),
          track("h2", [[1200, 92, 40]]),
          track("h3", [[1400, 90, 56]]),
          track("h4", [[1400, 86, 50]]),
        ], 4000),
      ];
    }
    case "conditioned":
    default: {
      const homeN = Math.max(3, Math.floor(n / 2));
      const spread = (count: number, x: number) => Array.from({ length: count }, (_, i) => [x + (i % 2) * 8, 15 + (70 / Math.max(1, count - 1)) * i] as const);
      const ents = [
        goal(1, 1, 50), goal(2, 99, 50),
        zone(1, 0, 0, 100, 100, "Playing area"),
        ...spread(homeN, 25).map(([x, y], i) => player(i + 1, "home", x, y)),
        ...spread(homeN, 65).map(([x, y], i) => player(i + 1, "away", x, y)),
        ball(30, 50),
      ];
      return [
        base(key, "Conditioned game", "Max 3 touches; goals from quick transitions count double.", "full", ents, [
          track("ball", [[1500, 45, 40], [3000, 60, 55], [4500, 80, 48]]),
        ], 6000),
      ];
    }
  }
}

export const TEMPLATE_KEYS = Object.keys(TEMPLATE_LABELS) as TemplateKey[];
