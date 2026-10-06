import { PrismaClient, type Position, type PlayerStatus, type ResponseStatus, type DominantFoot, type Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { buildMockDraft } from "../src/modules/ai/mock-provider";
import { draftToScenes } from "../src/modules/ai/storyboard";
import { assignToSlots } from "../src/modules/matchday/lineup";
import { formationSlots } from "../src/modules/matchday/formations";

const db = new PrismaClient();
const PASSWORD = "touchline123";
const DAY = 86400_000;

// Deterministic PRNG so the demo data is stable between runs.
let seedState = 42;
const rand = () => {
  seedState = (seedState * 1664525 + 1013904223) % 4294967296;
  return seedState / 4294967296;
};

/** A date `offset` days from today at the given local hour. */
function at(offset: number, hour: number, minute = 0) {
  const d = new Date(Date.now() + offset * DAY);
  d.setHours(hour, minute, 0, 0);
  return d;
}

const PLAYERS: [string, string, number, Position, DominantFoot, PlayerStatus, number][] = [
  // first, last, number, pos, foot, status, reliability (0-1)
  ["Conor", "Walsh", 1, "GK", "RIGHT", "AVAILABLE", 0.95],
  ["Eoin", "Brennan", 13, "GK", "RIGHT", "AVAILABLE", 0.85],
  ["Liam", "Gallagher", 25, "GK", "LEFT", "AVAILABLE", 0.7],
  ["Darragh", "Nolan", 2, "RB", "RIGHT", "AVAILABLE", 0.92],
  ["Shane", "Kavanagh", 3, "LB", "LEFT", "AVAILABLE", 0.9],
  ["Cian", "Doyle", 4, "CB", "RIGHT", "AVAILABLE", 0.97],
  ["Ronan", "Fitzgerald", 5, "CB", "LEFT", "INJURED", 0.88],
  ["Padraig", "Murphy", 15, "CB", "RIGHT", "AVAILABLE", 0.8],
  ["Niall", "Byrne", 12, "RB", "RIGHT", "UNAVAILABLE", 0.6],
  ["Jack", "O'Reilly", 18, "LB", "LEFT", "AVAILABLE", 0.75],
  ["Aaron", "McCarthy", 6, "CDM", "RIGHT", "AVAILABLE", 0.96],
  ["Dylan", "Healy", 8, "CM", "BOTH", "AVAILABLE", 0.93],
  ["Kevin", "Lynch", 14, "CM", "RIGHT", "DOUBTFUL", 0.82],
  ["Sean", "Dunne", 16, "CM", "RIGHT", "AVAILABLE", 0.7],
  ["Mark", "Quinn", 10, "CAM", "LEFT", "AVAILABLE", 0.9],
  ["Tadhg", "Hegarty", 20, "CDM", "RIGHT", "SUSPENDED", 0.78],
  ["Oisin", "Farrell", 7, "RW", "LEFT", "AVAILABLE", 0.88],
  ["Ben", "Regan", 11, "LW", "RIGHT", "AVAILABLE", 0.84],
  ["Adam", "Tierney", 17, "RM", "RIGHT", "AVAILABLE", 0.65],
  ["Luke", "Maguire", 9, "ST", "RIGHT", "AVAILABLE", 0.94],
  ["Rory", "Kelleher", 19, "ST", "LEFT", "INJURED", 0.8],
  ["Callum", "Rooney", 21, "ST", "RIGHT", "AVAILABLE", 0.72],
  ["Ethan", "Costigan", 22, "LW", "LEFT", "AVAILABLE", 0.6],
];

async function main() {
  console.log("Resetting demo data…");
  await db.club.deleteMany();
  await db.user.deleteMany();

  const hash = await bcrypt.hash(PASSWORD, 8);
  const club = await db.club.create({ data: { name: "Liffey Rovers FC", shortName: "Liffey Rovers", slug: "liffey-rovers", city: "Dublin", primaryHex: "#0f766e" } });
  const season = await db.season.create({ data: { clubId: club.id, name: "2026/27", startsOn: new Date("2026-08-01"), endsOn: new Date("2027-05-31"), isCurrent: true } });
  const team = await db.team.create({ data: { clubId: club.id, name: "First Team", level: "Senior Men", competition: "Metropolitan Senior League · Premier Division" } });
  await db.team.create({ data: { clubId: club.id, name: "Reserves", level: "Senior Men", competition: "Metropolitan Reserve League" } });

  const staff: [string, string, Role][] = [
    ["Platform Admin", "platform@touchline.test", "PLATFORM_ADMIN"],
    ["Fiona Casey", "admin@liffeyrovers.test", "CLUB_ADMIN"],
    ["Declan Moran", "coach@liffeyrovers.test", "HEAD_COACH"],
    ["Brian Hayes", "assistant@liffeyrovers.test", "ASSISTANT_COACH"],
    ["Aisling Burke", "analyst@liffeyrovers.test", "ANALYST"],
    ["Tom Gleeson", "physio@liffeyrovers.test", "PHYSIO"],
  ];
  for (const [name, email, role] of staff) {
    const user = await db.user.create({ data: { name, email, passwordHash: hash } });
    await db.membership.create({ data: { userId: user.id, clubId: club.id, teamId: team.id, role } });
  }

  // Players
  const players: { id: string; position: Position; status: PlayerStatus; rel: number; last: string }[] = [];
  for (const [first, last, number, position, foot, status, rel] of PLAYERS) {
    const isDemoPlayer = last === "Healy";
    let userId: string | undefined;
    if (isDemoPlayer) {
      const user = await db.user.create({ data: { name: `${first} ${last}`, email: "player@liffeyrovers.test", passwordHash: hash } });
      await db.membership.create({ data: { userId: user.id, clubId: club.id, teamId: team.id, role: "PLAYER" } });
      userId = user.id;
    }
    const p = await db.player.create({
      data: {
        clubId: club.id, teamId: team.id, userId, firstName: first, lastName: last, squadNumber: number, position, dominantFoot: foot, status,
        email: `${first}.${last}`.toLowerCase().replace(/[^a-z.]/g, "") + "@example.com",
        phone: `+353 85 ${String(1000000 + Math.floor(rand() * 8999999))}`,
        dateOfBirth: new Date(1993 + Math.floor(rand() * 11), Math.floor(rand() * 12), 1 + Math.floor(rand() * 27)),
        coachNotes: last === "Maguire" ? "Best finisher in the group. Needs to press with more intent." : last === "Doyle" ? "Captain material. Leads the back line." : null,
        fitnessNotes: last === "Lynch" ? "Tight calf after Saturday. Assess pre-session." : null,
        statusNote:
          last === "Fitzgerald" ? "Grade 1 hamstring strain" :
          last === "Kelleher" ? "Ankle ligament sprain" :
          last === "Byrne" ? "Away for work until Friday" :
          last === "Lynch" ? "Calf tightness" :
          last === "Hegarty" ? "Two-match ban (red card)" : null,
        returnDate:
          last === "Fitzgerald" ? at(9, 0) : last === "Kelleher" ? at(21, 0) :
          last === "Byrne" ? at(3, 0) : last === "Hegarty" ? at(8, 0) : null,
      },
    });
    players.push({ id: p.id, position, status, rel, last });
  }
  const byLast = (l: string) => players.find((p) => p.last === l)!;

  // Injuries (open + history)
  await db.injury.createMany({
    data: [
      { playerId: byLast("Fitzgerald").id, description: "Grade 1 hamstring strain", bodyPart: "Hamstring", severity: "MODERATE", startedOn: at(-12, 0), expectedReturn: at(9, 0) },
      { playerId: byLast("Kelleher").id, description: "Ankle ligament sprain", bodyPart: "Ankle", severity: "MODERATE", startedOn: at(-9, 0), expectedReturn: at(21, 0) },
      { playerId: byLast("Quinn").id, description: "Quad contusion", bodyPart: "Quad", severity: "MINOR", startedOn: at(-40, 0), returnedOn: at(-33, 0) },
      { playerId: byLast("Farrell").id, description: "Knee sprain (returned last week)", bodyPart: "Knee", severity: "MODERATE", startedOn: at(-35, 0), returnedOn: at(-6, 0), notes: "Phased return: monitor minutes." },
      { playerId: byLast("Maguire").id, description: "Adductor tightness", bodyPart: "Groin", severity: "MINOR", startedOn: at(-60, 0), returnedOn: at(-52, 0) },
      { playerId: byLast("Doyle").id, description: "Concussion protocol", bodyPart: "Head", severity: "SEVERE", startedOn: at(-75, 0), returnedOn: at(-58, 0) },
    ],
  });

  // Past completed sessions with attendance (feeds reports)
  const pastTitles = ["Possession & rondos", "Defensive shape", "Transition game", "Finishing circuit", "Set-piece routines", "Pressing patterns", "Build-up play", "Match prep: shape"];
  const pastSessions: { id: string; date: Date }[] = [];
  for (let i = 0; i < pastTitles.length; i++) {
    const date = at(-(3 + i * 3.5 | 0), 19, 30);
    const s = await db.trainingSession.create({
      data: { teamId: team.id, seasonId: season.id, title: pastTitles[i], objective: `Coaching focus: ${pastTitles[i].toLowerCase()}.`, scheduledAt: date, durationMin: 90, status: "COMPLETED", tags: ["shape work"], sharedWithPlayers: false },
    });
    pastSessions.push({ id: s.id, date });
    const req = await db.availabilityRequest.create({ data: { teamId: team.id, kind: "TRAINING", title: pastTitles[i], eventDate: date, sessionId: s.id } });
    for (const p of players) {
      const r = rand();
      const resp: ResponseStatus = r < p.rel * 0.9 ? "YES" : r < p.rel ? "MAYBE" : r < 0.97 ? "NO" : "PENDING";
      await db.availabilityResponse.create({ data: { requestId: req.id, playerId: p.id, status: resp, respondedAt: resp === "PENDING" ? null : new Date(date.getTime() - DAY) } });
      await db.attendanceRecord.create({ data: { sessionId: s.id, playerId: p.id, attended: resp === "YES" && rand() < 0.97 || (resp === "MAYBE" && rand() < 0.5) } });
    }
  }
  // A cancelled session for completion stats
  await db.trainingSession.create({ data: { teamId: team.id, seasonId: season.id, title: "Cancelled: pitch waterlogged", scheduledAt: at(-17, 19, 30), durationMin: 90, status: "CANCELLED" } });

  // Featured upcoming session: full plan + simulation scenes
  const draft = buildMockDraft({ prompt: "I have 16 players, 90 minutes, small pitch, focus on pressing and finishing, 2 players returning from injury, end with a conditioned game", availablePlayers: 16 });
  const sceneRows = draftToScenes(draft);
  const featured = await db.trainingSession.create({
    data: {
      teamId: team.id, seasonId: season.id, title: "Pressing triggers & finishing", objective: draft.objective, levelTag: "Senior",
      scheduledAt: at(2, 19, 30), durationMin: draft.durationMin, status: "PLANNED", tags: ["pressing", "finishing"], equipment: draft.equipment,
      coachingPoints: draft.coachingPoints, playerNotes: draft.playerNotes,
      staffNotes: "Farrell and Quinn returning from injury: controlled load, no full-intensity duels in block 2.\n" + draft.staffNotes,
      sharedWithPlayers: true, aiGenerated: true,
      blocks: { create: draft.blocks.map((b, i) => ({ ...b, order: i })) },
    },
    include: { blocks: { orderBy: { order: "asc" } } },
  });
  await db.simulationScene.createMany({
    data: sceneRows.map((s, i) => ({ sessionId: featured.id, blockId: featured.blocks[s.blockIndex]?.id ?? null, order: i, name: s.scene.name, data: s.scene })),
  });
  const featuredReq = await db.availabilityRequest.create({ data: { teamId: team.id, kind: "TRAINING", title: featured.title, eventDate: featured.scheduledAt!, dueAt: at(1, 18), sessionId: featured.id } });

  // Thursday session (draft) + a reusable template
  const thursday = await db.trainingSession.create({
    data: {
      teamId: team.id, seasonId: season.id, title: "Match prep: shape & set pieces", objective: "Sharpen team shape and set-piece roles ahead of Saturday.", scheduledAt: at(4, 19, 30),
      durationMin: 75, status: "PLANNED", tags: ["shape work", "attacking set pieces", "defending set pieces"], equipment: ["Cones", "Bibs", "Goals"],
      playerNotes: "Light session. Be on time: we finish with a team meeting.", sharedWithPlayers: true,
      blocks: { create: [
        { order: 0, name: "Activation", phase: "Warm-up", durationMin: 15, intensity: "LOW", pitchArea: "Small pitch", playerCount: 16, equipment: ["Cones"], coachingPoints: ["Sharp passing"] },
        { order: 1, name: "Shape vs. unopposed press", phase: "Main", durationMin: 30, intensity: "MEDIUM", pitchArea: "Half pitch", playerCount: 16, equipment: ["Bibs", "Poles"], coachingPoints: ["Distances between lines"] },
        { order: 2, name: "Set-piece routines", phase: "Main", durationMin: 30, intensity: "LOW", pitchArea: "Half pitch", playerCount: 16, equipment: ["Goals"], coachingPoints: ["Decoy runs"] },
      ] },
    },
  });
  await db.availabilityRequest.create({ data: { teamId: team.id, kind: "TRAINING", title: thursday.title, eventDate: thursday.scheduledAt!, sessionId: thursday.id } });
  const tpl = buildMockDraft({ prompt: "14 players, 60 minutes, transition and build-up", availablePlayers: 14 });
  const tplRows = draftToScenes(tpl);
  const template = await db.trainingSession.create({
    data: {
      teamId: team.id, seasonId: season.id, title: "Template: transition & build-up (60 min)", objective: tpl.objective, durationMin: tpl.durationMin, status: "DRAFT", isTemplate: true,
      tags: tpl.tags, equipment: tpl.equipment, coachingPoints: tpl.coachingPoints, playerNotes: tpl.playerNotes,
      blocks: { create: tpl.blocks.map((b, i) => ({ ...b, order: i })) },
    },
    include: { blocks: { orderBy: { order: "asc" } } },
  });
  await db.simulationScene.createMany({ data: tplRows.map((s, i) => ({ sessionId: template.id, blockId: template.blocks[s.blockIndex]?.id ?? null, order: i, name: s.scene.name, data: s.scene })) });

  // Upcoming availability responses: mixed, some pending
  const upcomingReqs = await Promise.all([featuredReq].map((r) => r));
  const thursdayReq = await db.availabilityRequest.findUniqueOrThrow({ where: { sessionId: thursday.id } });
  for (const req of [...upcomingReqs, thursdayReq]) {
    for (const p of players) {
      const r = rand();
      let status: ResponseStatus = r < 0.55 ? "YES" : r < 0.65 ? "MAYBE" : r < 0.72 ? "NO" : "PENDING";
      if (p.status === "INJURED" || p.status === "SUSPENDED") status = "NO";
      await db.availabilityResponse.create({ data: { requestId: req.id, playerId: p.id, status, respondedAt: status === "PENDING" ? null : new Date() } });
    }
  }

  // Past fixtures (results + squads feed selection history)
  const opponents = ["Clonliffe Athletic", "Ballybrack United", "St. Enda's", "Docklands FC"];
  const results: [number, number][] = [[2, 1], [0, 0], [3, 1], [1, 2]];
  const xiIds = ["Walsh", "Nolan", "Doyle", "Murphy", "Kavanagh", "McCarthy", "Healy", "Quinn", "Farrell", "Regan", "Maguire"];
  for (let i = 0; i < opponents.length; i++) {
    const date = at(-(6 + i * 7), 15);
    const f = await db.fixture.create({
      data: { teamId: team.id, seasonId: season.id, opponent: opponents[i], competition: "Premier Division", kickoffAt: date, isHome: i % 2 === 0, venue: i % 2 === 0 ? "Liffey Park" : "Away", status: "COMPLETED", goalsFor: results[i][0], goalsAgainst: results[i][1], squadShared: true },
    });
    const bench = ["Brennan", "Kelleher", "Dunne", "Rooney", "Tierney", "O'Reilly", "Costigan"];
    await db.matchdaySquadEntry.createMany({
      data: [
        ...xiIds.map((l) => ({ fixtureId: f.id, playerId: byLast(l).id, role: "STARTER" as const })),
        ...bench.slice(i % 2).slice(0, 7).map((l) => ({ fixtureId: f.id, playerId: byLast(l).id, role: "BENCH" as const })),
      ],
    });
  }

  // Upcoming fixture with squad + tactical board
  const fixture = await db.fixture.create({
    data: {
      teamId: team.id, seasonId: season.id, opponent: "Harbour Rangers", competition: "Premier Division", kickoffAt: at(5, 15), isHome: true, venue: "Liffey Park",
      preMatchPlan: "12:30 team meeting. 13:30 warm-up. Walk the pitch at 14:00. Kick-off 15:00.",
      tacticalNotes: "Press their left-back on the trigger. Quick switches to Farrell on the right. Protect the half-spaces when we lose it.",
      squadShared: true,
    },
  });
  await db.availabilityRequest.create({ data: { teamId: team.id, kind: "MATCH", title: `vs ${fixture.opponent}`, eventDate: fixture.kickoffAt, fixtureId: fixture.id } });
  const matchReq = await db.availabilityRequest.findUniqueOrThrow({ where: { fixtureId: fixture.id } });
  for (const p of players) {
    const r = rand();
    let status: ResponseStatus = r < 0.7 ? "YES" : r < 0.78 ? "MAYBE" : r < 0.85 ? "NO" : "PENDING";
    if (p.status === "INJURED" || p.status === "SUSPENDED") status = "NO";
    await db.availabilityResponse.create({ data: { requestId: matchReq.id, playerId: p.id, status, respondedAt: status === "PENDING" ? null : new Date() } });
  }

  const starters = ["Walsh", "Nolan", "Doyle", "Murphy", "Kavanagh", "McCarthy", "Healy", "Quinn", "Farrell", "Regan", "Maguire"].map(byLast);
  const assignment = assignToSlots("4-3-3", starters.map((s) => ({ id: s.id, position: s.position })));
  const slotOf = Object.fromEntries(Object.entries(assignment).filter(([, v]) => v).map(([k, v]) => [v as string, k]));
  await db.matchdaySquadEntry.createMany({
    data: [
      ...starters.map((s) => ({ fixtureId: fixture.id, playerId: s.id, role: "STARTER" as const, slot: slotOf[s.id] ?? null })),
      ...["Brennan", "Dunne", "Rooney", "Tierney", "O'Reilly", "Costigan"].map((l) => ({ fixtureId: fixture.id, playerId: byLast(l).id, role: "BENCH" as const })),
    ],
  });
  await db.fixture.update({
    where: { id: fixture.id },
    data: {
      captainId: byLast("Doyle").id,
      setPieces: { penalties: byLast("Maguire").id, cornersLeft: byLast("Quinn").id, cornersRight: byLast("Farrell").id, freeKicksDirect: byLast("Quinn").id, freeKicksWide: byLast("Healy").id, throwIns: byLast("Nolan").id },
    },
  });

  const slots = formationSlots("4-3-3");
  const press = slots.map((s) => ({ slot: s.id, playerId: assignment[s.id] ?? null, x: Math.min(95, s.x + (s.x > 30 ? 8 : 4)), y: s.y }));
  await db.tacticalBoard.create({
    data: {
      fixtureId: fixture.id, plan: "A", name: "Plan A: high press", formation: "4-3-3", shared: true,
      notes: "Front three press as a unit; #8 screens the half-space.",
      scenes: [
        { name: "Base shape", positions: slots.map((s) => ({ slot: s.id, playerId: assignment[s.id] ?? null, x: s.x, y: s.y })), annotations: [{ id: "n1", text: "Switch to Farrell", x: 60, y: 14 }], instruction: "Hold the shape, stay connected between lines." },
        { name: "Pressing shape", positions: press, annotations: [{ id: "n2", text: "Trigger: pass to LB", x: 52, y: 90 }], instruction: "On the trigger the whole team steps up 10m." },
      ],
    },
  });

  console.log(`Seeded ${PLAYERS.length} players, ${pastSessions.length + 4} sessions, 5 fixtures.`);
  console.log(`Login: coach@liffeyrovers.test / ${PASSWORD}`);
}

main().then(() => db.$disconnect()).catch(async (e) => { console.error(e); await db.$disconnect(); process.exit(1); });
