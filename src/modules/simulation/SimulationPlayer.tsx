"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";
import { frameAt, sceneOffsets, totalDuration } from "./engine";
import { Pitch, SceneLayer } from "./Pitch";
import type { Scene } from "./schema";

export function usePlayback(total: number) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const raf = useRef<number | null>(null);
  const last = useRef(0);

  useEffect(() => {
    if (!playing) return;
    last.current = performance.now();
    const tick = (now: number) => {
      const dt = now - last.current;
      last.current = now;
      setT((prev) => {
        const next = prev + dt * speed;
        if (next >= total) {
          setPlaying(false);
          return total;
        }
        return next;
      });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [playing, speed, total]);

  const play = useCallback(() => {
    setT((prev) => (prev >= total ? 0 : prev));
    setPlaying(true);
  }, [total]);
  const pause = useCallback(() => setPlaying(false), []);
  const restart = useCallback(() => {
    setT(0);
    setPlaying(true);
  }, []);
  return { t, setT, playing, play, pause, restart, speed, setSpeed };
}

export function SimulationPlayer({ scenes, compact = false }: { scenes: Scene[]; compact?: boolean }) {
  const total = totalDuration(scenes);
  const pb = usePlayback(total);
  const frame = frameAt(scenes, pb.t);
  const offsets = sceneOffsets(scenes);

  if (!frame) {
    return <div className="rounded-lg border border-dashed p-8 text-center text-sm text-slate-500">No scenes yet.</div>;
  }
  const scene = scenes[frame.sceneIndex];
  const step = (dir: 1 | -1) => {
    pb.pause();
    const idx = Math.min(scenes.length - 1, Math.max(0, frame.sceneIndex + dir));
    pb.setT(offsets[idx]);
  };

  return (
    <div className="space-y-3" data-testid="simulation-player">
      <div className="overflow-hidden rounded-xl bg-ink p-2 shadow-card">
        <Pitch variant={scene.pitch}>
          <SceneLayer variant={scene.pitch} entities={frame.entities} arrows={frame.arrows} opacity={frame.opacity} />
        </Pitch>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-label="Previous scene" onClick={() => step(-1)} className="rounded-md border bg-white p-2 hover:bg-slate-50"><SkipBack size={16} /></button>
        {pb.playing ? (
          <button type="button" aria-label="Pause" onClick={pb.pause} className="rounded-md bg-brand-700 p-2 text-white hover:bg-brand-600"><Pause size={16} /></button>
        ) : (
          <button type="button" aria-label="Play" onClick={pb.play} className="rounded-md bg-brand-700 p-2 text-white hover:bg-brand-600"><Play size={16} /></button>
        )}
        <button type="button" aria-label="Restart" onClick={pb.restart} className="rounded-md border bg-white p-2 hover:bg-slate-50"><RotateCcw size={16} /></button>
        <button type="button" aria-label="Next scene" onClick={() => step(1)} className="rounded-md border bg-white p-2 hover:bg-slate-50"><SkipForward size={16} /></button>
        <input
          aria-label="Timeline"
          type="range"
          min={0}
          max={Math.max(1, total)}
          value={Math.round(pb.t)}
          onChange={(e) => { pb.pause(); pb.setT(Number(e.target.value)); }}
          className="mx-2 h-1 min-w-[120px] flex-1 accent-teal-700"
        />
        <select aria-label="Speed" value={pb.speed} onChange={(e) => pb.setSpeed(Number(e.target.value))} className="rounded-md border bg-white px-2 py-1.5 text-xs">
          {[0.5, 1, 2].map((s) => <option key={s} value={s}>{s}x</option>)}
        </select>
        <span className="text-xs tabular-nums text-slate-500" data-testid="sim-clock">
          {(pb.t / 1000).toFixed(1)}s / {(total / 1000).toFixed(1)}s
        </span>
      </div>

      {!compact && (
        <div className="flex flex-wrap gap-2">
          {scenes.map((s, i) => (
            <button
              key={s.id + i}
              type="button"
              onClick={() => { pb.pause(); pb.setT(offsets[i]); }}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${i === frame.sceneIndex ? "border-brand-700 bg-brand-50 text-brand-700" : "bg-white text-slate-600 hover:bg-slate-50"}`}
            >
              {i + 1}. {s.name}
            </button>
          ))}
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.p
          key={scene.id + frame.sceneIndex}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700"
          data-testid="sim-caption"
        >
          <span className="font-semibold">{scene.name}.</span> {scene.caption}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
