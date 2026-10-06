"use client";

import type { PointerEvent, ReactNode, Ref } from "react";
import type { Arrow, Entity, Track } from "./schema";

export type PitchVariant = "full" | "half" | "small";

export const PITCH_DIMS: Record<PitchVariant, { w: number; h: number }> = {
  full: { w: 105, h: 68 },
  half: { w: 52.5, h: 68 },
  small: { w: 60, h: 40 },
};

/** Normalised (0-100) scene coordinate -> SVG viewBox units. */
export function project(variant: PitchVariant, x: number, y: number) {
  const d = PITCH_DIMS[variant];
  return { x: (x / 100) * d.w, y: (y / 100) * d.h };
}

/** Browser pointer event -> normalised coordinates. */
export function pointerToPitch(svg: SVGSVGElement, e: { clientX: number; clientY: number }, variant: PitchVariant) {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  const ctm = svg.getScreenCTM();
  if (!ctm) return { x: 50, y: 50 };
  const p = pt.matrixTransform(ctm.inverse());
  const d = PITCH_DIMS[variant];
  return {
    x: Math.min(100, Math.max(0, (p.x / d.w) * 100)),
    y: Math.min(100, Math.max(0, (p.y / d.h) * 100)),
  };
}

function Markings({ variant }: { variant: PitchVariant }) {
  const line = { stroke: "rgba(255,255,255,.75)", strokeWidth: 0.25, fill: "none" } as const;
  if (variant === "small") {
    return <rect x={1} y={1} width={58} height={38} {...line} />;
  }
  const offset = variant === "half" ? -52.5 : 0;
  return (
    <g transform={`translate(${offset} 0)`}>
      <rect x={0.5} y={0.5} width={104} height={67} {...line} />
      <line x1={52.5} y1={0.5} x2={52.5} y2={67.5} {...line} />
      <circle cx={52.5} cy={34} r={9.15} {...line} />
      <circle cx={52.5} cy={34} r={0.4} fill="white" />
      {[0, 1].map((s) => {
        const x = s === 0 ? 0.5 : 104.5;
        const dir = s === 0 ? 1 : -1;
        return (
          <g key={s}>
            <rect x={s === 0 ? x : x - 16.5} y={13.85} width={16.5} height={40.3} {...line} />
            <rect x={s === 0 ? x : x - 5.5} y={24.85} width={5.5} height={18.3} {...line} />
            <circle cx={x + dir * 11} cy={34} r={0.4} fill="white" />
            <path d={`M ${x + dir * 16.5} ${34 - 7.3} A 9.15 9.15 0 0 ${s === 0 ? 1 : 0} ${x + dir * 16.5} ${34 + 7.3}`} {...line} />
          </g>
        );
      })}
    </g>
  );
}

export function Pitch({
  variant,
  children,
  svgRef,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  className = "",
  cursor,
}: {
  variant: PitchVariant;
  children?: ReactNode;
  svgRef?: Ref<SVGSVGElement>;
  onPointerDown?: (e: PointerEvent<SVGSVGElement>) => void;
  onPointerMove?: (e: PointerEvent<SVGSVGElement>) => void;
  onPointerUp?: (e: PointerEvent<SVGSVGElement>) => void;
  className?: string;
  cursor?: string;
}) {
  const d = PITCH_DIMS[variant];
  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${d.w} ${d.h}`}
      className={`w-full select-none touch-none rounded-lg ${className}`}
      style={{ cursor, aspectRatio: `${d.w} / ${d.h}` }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      data-testid="pitch"
    >
      <defs>
        <pattern id="stripes" width={d.w / 10} height={d.h} patternUnits="userSpaceOnUse">
          <rect width={d.w / 20} height={d.h} fill="#15803d" />
          <rect x={d.w / 20} width={d.w / 20} height={d.h} fill="#16873f" />
        </pattern>
        <marker id="arrowhead" markerWidth="4" markerHeight="4" refX="3" refY="2" orient="auto">
          <path d="M0,0 L4,2 L0,4 z" fill="rgba(255,255,255,.9)" />
        </marker>
      </defs>
      <rect width={d.w} height={d.h} fill="url(#stripes)" />
      <Markings variant={variant} />
      {children}
    </svg>
  );
}

const SIDE_FILL = { home: "#1d4ed8", away: "#dc2626", neutral: "#f59e0b" } as const;

export function SceneLayer({
  variant,
  entities,
  arrows = [],
  tracks = [],
  showPaths = false,
  selectedId,
  onEntityPointerDown,
  opacity = 1,
}: {
  variant: PitchVariant;
  entities: Entity[];
  arrows?: Arrow[];
  tracks?: Track[];
  showPaths?: boolean;
  selectedId?: string | null;
  onEntityPointerDown?: (e: PointerEvent<SVGGElement>, entity: Entity) => void;
  opacity?: number;
}) {
  const d = PITCH_DIMS[variant];
  const k = d.h / 68;
  const byId = new Map(entities.map((e) => [e.id, e]));
  const P = (x: number, y: number) => project(variant, x, y);

  const zones = entities.filter((e) => e.kind === "zone");
  const others = entities.filter((e) => e.kind !== "zone");

  return (
    <g opacity={opacity}>
      {zones.map((z) => {
        const a = P(z.x, z.y);
        const w = ((z.w ?? 20) / 100) * d.w;
        const h = ((z.h ?? 20) / 100) * d.h;
        return (
          <g key={z.id} onPointerDown={(e) => onEntityPointerDown?.(e, z)} style={{ cursor: onEntityPointerDown ? "move" : undefined }}>
            <rect x={a.x} y={a.y} width={w} height={h} fill="rgba(250,204,21,.14)" stroke={selectedId === z.id ? "#fff" : "rgba(250,204,21,.9)"} strokeWidth={0.3 * k} strokeDasharray={`${1.2 * k} ${0.8 * k}`} />
            {z.label && (
              <text x={a.x + 0.8 * k} y={a.y + 2.4 * k} fontSize={1.8 * k} fill="rgba(255,255,255,.9)" style={{ pointerEvents: "none" }}>
                {z.label}
              </text>
            )}
          </g>
        );
      })}

      {showPaths &&
        tracks.map((tr) => {
          const e = byId.get(tr.entityId);
          if (!e || tr.keyframes.length === 0) return null;
          const pts = [{ x: e.x, y: e.y }, ...[...tr.keyframes].sort((a, b) => a.t - b.t)].map((p) => P(p.x, p.y));
          const dash = e.kind === "ball" ? "none" : `${0.9 * k} ${0.7 * k}`;
          return (
            <polyline
              key={tr.entityId}
              points={pts.map((p) => `${p.x},${p.y}`).join(" ")}
              fill="none"
              stroke={e.kind === "ball" ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.6)"}
              strokeWidth={0.28 * k}
              strokeDasharray={dash}
              markerEnd="url(#arrowhead)"
              pointerEvents="none"
            />
          );
        })}

      {arrows.map((a) => {
        const f = P(a.from.x, a.from.y);
        const t = P(a.to.x, a.to.y);
        return (
          <line
            key={a.id}
            x1={f.x} y1={f.y} x2={t.x} y2={t.y}
            stroke="rgba(255,255,255,.9)"
            strokeWidth={0.32 * k}
            strokeDasharray={a.kind === "pass" ? "none" : `${0.9 * k} ${0.7 * k}`}
            markerEnd="url(#arrowhead)"
            pointerEvents="none"
          />
        );
      })}

      {others.map((e) => {
        const p = P(e.x, e.y);
        const sel = selectedId === e.id;
        const common = { onPointerDown: (ev: PointerEvent<SVGGElement>) => onEntityPointerDown?.(ev, e), style: { cursor: onEntityPointerDown ? "grab" : undefined } };
        return (
          <g key={e.id} data-entity={e.id} {...common}>
            {sel && <circle cx={p.x} cy={p.y} r={3.2 * k} fill="none" stroke="#fff" strokeWidth={0.3 * k} />}
            {e.kind === "player" && (
              <>
                <circle cx={p.x} cy={p.y} r={2 * k} fill={SIDE_FILL[e.side]} stroke="#fff" strokeWidth={0.3 * k} />
                <text x={p.x} y={p.y + 0.7 * k} textAnchor="middle" fontSize={1.8 * k} fontWeight={700} fill="#fff" style={{ pointerEvents: "none" }}>
                  {e.label}
                </text>
              </>
            )}
            {e.kind === "cone" && <polygon points={`${p.x},${p.y - 1.5 * k} ${p.x + 1.2 * k},${p.y + 1 * k} ${p.x - 1.2 * k},${p.y + 1 * k}`} fill="#f97316" stroke="#fff" strokeWidth={0.15 * k} />}
            {e.kind === "pole" && <rect x={p.x - 0.35 * k} y={p.y - 2 * k} width={0.7 * k} height={4 * k} fill="#fde047" stroke="#713f12" strokeWidth={0.1 * k} />}
            {e.kind === "goal" && <rect x={p.x - 1.2 * k} y={p.y - 3.66 * k} width={2.4 * k} height={7.32 * k} fill="rgba(255,255,255,.25)" stroke="#fff" strokeWidth={0.35 * k} />}
            {e.kind === "minigoal" && <rect x={p.x - 0.9 * k} y={p.y - 1.8 * k} width={1.8 * k} height={3.6 * k} fill="rgba(255,255,255,.25)" stroke="#fff" strokeWidth={0.3 * k} />}
            {e.kind === "ball" && <circle cx={p.x} cy={p.y} r={1 * k} fill="#fff" stroke="#111827" strokeWidth={0.25 * k} />}
            {e.label && e.kind !== "player" && e.kind !== "ball" && (
              <text x={p.x} y={p.y + 4 * k} textAnchor="middle" fontSize={1.6 * k} fill="#fff" style={{ pointerEvents: "none" }}>
                {e.label}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}
