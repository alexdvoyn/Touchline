# Simulation engine

The simulator is a practical 2D coaching visualisation, not a physics engine.

- **Scene**: pitch variant (full, half, small), duration, caption, entities (player, cone, pole, goal, minigoal, ball, zone) with 0–100 normalised coordinates, tracks of timed waypoints, and static arrows. Validated by `schema.ts`.
- **Engine** (`engine.ts`, pure and deterministic): an entity's x/y is its t=0 keyframe; `positionAt` eases between waypoints; `sceneOffsets`/`totalDuration` concatenate scenes into one timeline; `frameAt(scenes, t)` returns entity positions, arrows and a fade opacity for scene transitions.
- **Rendering**: `Pitch.tsx` draws the SVG pitch and `SceneLayer`; `SimulationPlayer.tsx` drives a single clock with play, pause, restart, scene step, scrubber and speed.
- **Studio** (`SimulationStudio.tsx`): add and drag equipment/players, record movement paths, ball movement, arrows, manage multiple scenes and save with the session.
- **Templates**: `templates.ts` provides 8 drill templates; AI storyboards pick templates and `draftToScenes` builds deterministic scenes.
- **Sharing**: `/share/[token]` shows a read-only player view without login.
