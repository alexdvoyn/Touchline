import type { AIProvider, DraftBlock, SessionBrief, SessionDraft } from "./types";
import type { TemplateKey } from "@/modules/simulation/templates";

export interface ParsedBrief {
  players: number;
  minutes: number;
  pitch: "small" | "half" | "full";
  tags: string[];
  returning: number;
  conditionedGame: boolean;
}

const TAG_KEYWORDS: [string, RegExp][] = [
  ["pressing", /press/i],
  ["transition", /transition|counter/i],
  ["build-up", /build[\s-]?up|playing out|possession/i],
  ["finishing", /finish|shooting|shoot|scoring/i],
  ["defending set pieces", /defend\w*\s+set[\s-]?pieces?|defensive set[\s-]?pieces?/i],
  ["attacking set pieces", /attack\w*\s+set[\s-]?pieces?|corners?|set[\s-]?pieces?/i],
  ["shape work", /shape|structure|formation/i],
  ["recovery", /recover|regenerat|light session/i],
];

export function parseBrief(brief: SessionBrief): ParsedBrief {
  const text = brief.prompt;
  const players = Number(/(\d{1,2})\s*(?:players|man|men|lads|outfield)/i.exec(text)?.[1]) || brief.availablePlayers || 14;
  const hours = /(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/i.exec(text);
  const mins = /(\d{2,3})\s*(?:min|minutes|mins|')/i.exec(text);
  const minutes = Math.min(150, Math.max(30, mins ? Number(mins[1]) : hours ? Math.round(Number(hours[1]) * 60) : 75));
  const pitch = /small pitch|small area|small space|tight/i.test(text) ? "small" : /full pitch|big pitch|full-size/i.test(text) ? "full" : "half";
  const tags: string[] = [];
  for (const [tag, re] of TAG_KEYWORDS) if (re.test(text) && !tags.includes(tag)) tags.push(tag);
  // "defending set pieces" and generic set pieces should not both fire unless asked
  if (tags.includes("defending set pieces") && /corners?|attack/i.test(text) === false) {
    const i = tags.indexOf("attacking set pieces");
    if (i >= 0) tags.splice(i, 1);
  }
  if (tags.length === 0) tags.push("shape work", "transition");
  const returning = Number(/(\d+)\s*(?:players?\s*)?(?:are\s*|is\s*)?(?:returning|coming back)/i.exec(text)?.[1]) || (/returning from injur/i.test(text) ? 1 : 0);
  const conditionedGame = /conditioned game|small[\s-]sided|end with a game|finish with a game/i.test(text);
  return { players: Math.min(24, Math.max(6, players)), minutes, pitch, tags, returning, conditionedGame };
}

const TAG_BLOCKS: Record<string, { template: TemplateKey; name: string; objective: string; description: string; intensity: DraftBlock["intensity"]; points: string[]; equipment: string[] }> = {
  pressing: {
    template: "pressing", name: "Pressing triggers", intensity: "HIGH",
    objective: "Recognise pressing triggers and press as a coordinated unit.",
    description: "Team in shape vs. build-up unit. Trigger: pass to full-back / backwards pass. Nearest player presses, others compress and cut passing lanes.",
    points: ["Press on the trigger, not before", "Curved runs to cover the back-pass", "Compact distances between lines", "Win it, then go forward in 3 seconds"],
    equipment: ["Cones", "Bibs", "Goals"],
  },
  transition: {
    template: "transition", name: "Transition game", intensity: "HIGH",
    objective: "React instantly on losing and winning the ball.",
    description: "Possession game turning into a race to goal on turnover. 3-second rule to counter-press or to go direct.",
    points: ["Counter-press for 5 seconds", "First pass forward on regain", "Recovery runs through the middle", "Communicate the transition"],
    equipment: ["Cones", "Bibs", "Goals", "Spare balls"],
  },
  "build-up": {
    template: "buildup", name: "Build-up vs press", intensity: "MEDIUM",
    objective: "Play through the first line under pressure.",
    description: "GK and back line build against a pressing group; progress to target players in the middle third.",
    points: ["Scan before receiving", "Create passing angles with width and depth", "Use the pivot to bounce and switch", "Stay calm under pressure"],
    equipment: ["Cones", "Bibs", "Goals"],
  },
  finishing: {
    template: "finishing", name: "Finishing circuit", intensity: "MEDIUM",
    objective: "Increase shot quality and decision speed in the box.",
    description: "Combination play into the final third followed by a first-time finish. Rotate groups every rep.",
    points: ["Attack the ball into the box", "Pick your corner early", "Follow in for rebounds", "Quality of the final pass"],
    equipment: ["Goals", "Cones", "Balls (20+)"],
  },
  "defending set pieces": {
    template: "setpiece", name: "Defending set pieces", intensity: "MEDIUM",
    objective: "Clear marking and zonal responsibilities on corners and free kicks.",
    description: "Walk through assignments, then live reps against attacking routines.",
    points: ["Win first contact", "Know your zone or your man", "Organise the second ball", "Communicate with the GK"],
    equipment: ["Goals", "Cones", "Balls"],
  },
  "attacking set pieces": {
    template: "setpiece", name: "Attacking set pieces", intensity: "LOW",
    objective: "Rehearse 2–3 corner and free-kick routines.",
    description: "Run corner routines with decoy runs and a clear delivery target; finish with live reps.",
    points: ["Decoys before the target run", "Delivery quality", "Rest defence in place", "Attack the ball"],
    equipment: ["Goals", "Cones", "Balls"],
  },
  "shape work": {
    template: "buildup", name: "Shape work", intensity: "MEDIUM",
    objective: "Maintain team shape in and out of possession.",
    description: "Unopposed then opposed shadow play in the match formation. Coach pauses to correct spacing.",
    points: ["Distances between lines", "Shift as a unit with the ball", "Cover and balance", "Reset the shape after each phase"],
    equipment: ["Cones", "Bibs", "Poles"],
  },
  recovery: {
    template: "warmup", name: "Recovery & mobility", intensity: "LOW",
    objective: "Promote recovery and reduce soreness.",
    description: "Light possession, mobility work and stretching.",
    points: ["Low intensity, high quality", "Breathing and mobility", "Hydrate and refuel"],
    equipment: ["Cones", "Mats"],
  },
};

const round5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);

/** Deterministic, offline draft generator. Used when no AI key is configured or the provider fails. */
export function buildMockDraft(brief: SessionBrief): SessionDraft {
  const p = parseBrief(brief);
  const area = p.pitch === "small" ? "Small pitch" : p.pitch === "full" ? "Full pitch" : "Half pitch";
  const warm = p.minutes >= 60 ? round5(p.minutes * 0.15) : 10;
  const cool = p.minutes >= 60 ? 5 : 0;
  const game = p.conditionedGame ? round5(p.minutes * 0.22) : 0;
  const mainTags = p.tags.slice(0, 4);
  const mainTotal = Math.max(mainTags.length * 5, p.minutes - warm - cool - game);
  const per = mainTotal / mainTags.length;

  const blocks: DraftBlock[] = [];
  const storyboard: SessionDraft["storyboard"] = [];
  const equipment = new Set<string>(["Balls", "Bibs", "Cones"]);

  const push = (b: DraftBlock, template: TemplateKey, caption: string) => {
    blocks.push(b);
    storyboard.push({ blockIndex: blocks.length - 1, template, caption });
    b.equipment.forEach((e) => equipment.add(e));
  };

  push({
    name: "Dynamic warm-up with ball", phase: "Warm-up", objective: "Prepare the body and get touches on the ball.",
    description: "Passing patterns with mobility and activation, progressing to a possession rondo.",
    durationMin: warm, intensity: "LOW", pitchArea: "Small pitch", playerCount: p.players, equipment: ["Cones", "Balls"],
    coachingPoints: ["Quality of touch", "Communication", "Gradual increase in tempo"], transitionNote: "Short water break, then straight into the first theme.",
  }, "rondo", "Warm-up possession to get touches and tempo.");

  mainTags.forEach((tag, i) => {
    const t = TAG_BLOCKS[tag];
    const last = i === mainTags.length - 1;
    const dur = last ? Math.max(5, mainTotal - blocks.slice(1).reduce((s, b) => s + b.durationMin, 0)) : round5(per);
    push({
      name: t.name, phase: "Main", objective: t.objective, description: t.description,
      durationMin: dur, intensity: t.intensity, pitchArea: area, playerCount: p.players,
      equipment: t.equipment, coachingPoints: t.points,
      transitionNote: last && p.conditionedGame ? "Reset into two teams for the conditioned game." : "Brief coaching stop, rotate groups.",
    }, t.template, `${t.name}: ${t.points[0]}.`);
  });

  if (p.conditionedGame) {
    push({
      name: "Conditioned game", phase: "Game", objective: `Apply the session themes (${mainTags.join(", ")}) in a competitive game.`,
      description: "Two teams, bonus goals for actions linked to the session themes (e.g. goals after winning the ball high count double).",
      durationMin: game, intensity: "HIGH", pitchArea: "Full pitch", playerCount: p.players,
      equipment: ["Goals", "Bibs", "Cones"], coachingPoints: ["Transfer the themes into the game", "Constant communication", "Stop and coach key moments"],
      transitionNote: "Finish with a short cool-down.",
    }, "conditioned", "Conditioned game: bonus goals reward the session themes.");
  }

  if (cool > 0) {
    push({
      name: "Cool-down & debrief", phase: "Cool-down", objective: "Lower heart rate and recap key messages.",
      description: "Light jog, stretching and a two-minute coach debrief.", durationMin: cool, intensity: "LOW",
      pitchArea: area, playerCount: p.players, equipment: [], coachingPoints: ["Recap the 2 key messages", "Hydration and recovery"], transitionNote: "",
    }, "warmup", "Cool-down and debrief.");
  }

  // Make sure the plan sums exactly to the requested duration.
  const sum = blocks.reduce((s, b) => s + b.durationMin, 0);
  const diff = p.minutes - sum;
  const adjustable = blocks.find((b) => b.phase === "Main") ?? blocks[0];
  adjustable.durationMin = Math.max(1, adjustable.durationMin + diff);

  const staffNotes: string[] = [];
  if (p.returning > 0) {
    staffNotes.push(`${p.returning} player(s) returning from injury: keep them in controlled groups, non-contact in the first main block, and monitor load with the physio.`);
    blocks.find((b) => b.phase === "Main")!.coachingPoints.push("Returning players: controlled load, no full-intensity duels");
  }
  staffNotes.push(`Generated from brief: "${brief.prompt.trim().slice(0, 300)}"`);

  const title = `${mainTags.map((t) => t[0].toUpperCase() + t.slice(1)).slice(0, 2).join(" & ")} session`;
  return {
    title,
    objective: `Develop ${mainTags.join(", ")} with ${p.players} players over ${p.minutes} minutes${p.conditionedGame ? ", finishing with a conditioned game" : ""}.`,
    levelTag: "Senior",
    durationMin: p.minutes,
    tags: p.tags,
    equipment: [...equipment],
    coachingPoints: blocks.filter((b) => b.phase === "Main").flatMap((b) => b.coachingPoints.slice(0, 1)),
    playerNotes: `Arrive 15 minutes early. Focus today: ${mainTags.join(", ")}. Bring shin pads and a water bottle.`,
    staffNotes: staffNotes.join("\n"),
    blocks,
    storyboard,
  };
}

export class MockProvider implements AIProvider {
  readonly name = "mock";
  async generateSessionDraft(brief: SessionBrief): Promise<SessionDraft> {
    return buildMockDraft(brief);
  }
}
