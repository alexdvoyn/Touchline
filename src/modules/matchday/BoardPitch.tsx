"use client";

import { useRef, type PointerEvent } from "react";
import { Pitch, pointerToPitch, project } from "@/modules/simulation/Pitch";
import type { BoardScene } from "./schema";

export interface BoardPlayer { id: string; label: string; number: number | null }

/** Tactical board pitch. Interactive when onMove/onMoveAnnotation are provided, read-only otherwise. */
export function BoardPitch({ scene, assignment, players, onMove, onMoveAnnotation }: {
  scene: BoardScene;
  assignment: Record<string, string | null>;
  players: Map<string, BoardPlayer>;
  onMove?: (slot: string, x: number, y: number) => void;
  onMoveAnnotation?: (id: string, x: number, y: number) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ kind: "slot" | "note"; id: string } | null>(null);
  const interactive = Boolean(onMove);

  const down = (e: PointerEvent<SVGGElement>, kind: "slot" | "note", id: string) => {
    if (!interactive) return;
    e.stopPropagation();
    drag.current = { kind, id };
    svg.current?.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!drag.current || !svg.current) return;
    const p = pointerToPitch(svg.current, e, "full");
    const x = Math.round(p.x * 10) / 10;
    const y = Math.round(p.y * 10) / 10;
    if (drag.current.kind === "slot") onMove?.(drag.current.id, x, y);
    else onMoveAnnotation?.(drag.current.id, x, y);
  };

  return (
    <div className="rounded-xl bg-ink p-2 shadow-card">
      <Pitch variant="full" svgRef={svg} onPointerMove={move} onPointerUp={() => { drag.current = null; }}>
        {scene.positions.map((pos) => {
          const pid = assignment[pos.slot];
          const pl = pid ? players.get(pid) : undefined;
          const p = project("full", pos.x, pos.y);
          return (
            <g key={pos.slot} data-slot={pos.slot} onPointerDown={(e) => down(e, "slot", pos.slot)} style={{ cursor: interactive ? "grab" : undefined }}>
              <circle cx={p.x} cy={p.y} r={2.6} fill={pl ? "#1d4ed8" : "rgba(255,255,255,.15)"} stroke="#fff" strokeWidth={0.3} strokeDasharray={pl ? undefined : "0.8 0.6"} />
              <text x={p.x} y={p.y + 0.9} textAnchor="middle" fontSize={2.3} fontWeight={700} fill="#fff" style={{ pointerEvents: "none" }}>{pl ? pl.number ?? "" : pos.slot}</text>
              <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize={1.9} fill="#fff" style={{ pointerEvents: "none" }}>{pl ? pl.label : ""}</text>
            </g>
          );
        })}
        {scene.annotations.map((a) => {
          const p = project("full", a.x, a.y);
          return (
            <g key={a.id} onPointerDown={(e) => down(e, "note", a.id)} style={{ cursor: interactive ? "grab" : undefined }}>
              <rect x={p.x - 1} y={p.y - 2.4} width={Math.max(8, a.text.length * 1.25 + 2)} height={3.6} rx={0.8} fill="rgba(250,204,21,.95)" />
              <text x={p.x + 0.4} y={p.y} fontSize={2} fill="#1f2937" style={{ pointerEvents: "none" }}>{a.text}</text>
            </g>
          );
        })}
      </Pitch>
    </div>
  );
}
