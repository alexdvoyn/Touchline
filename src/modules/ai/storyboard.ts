import { uid } from "@/modules/simulation/engine";
import type { Scene } from "@/modules/simulation/schema";
import { buildTemplateScenes, type TemplateKey } from "@/modules/simulation/templates";
import type { SessionDraft } from "./types";

/** Turns the AI's storyboard hints into concrete, editable simulation scenes. */
export function draftToScenes(draft: SessionDraft): { blockIndex: number; scene: Scene }[] {
  return draft.storyboard.flatMap((item) => {
    const players = draft.blocks[item.blockIndex]?.playerCount ?? 12;
    return buildTemplateScenes(item.template as TemplateKey, players).map((scene) => ({
      blockIndex: Math.min(item.blockIndex, draft.blocks.length - 1),
      scene: { ...scene, id: uid("scene"), caption: item.caption ? `${item.caption} ${scene.caption}`.trim() : scene.caption },
    }));
  });
}
