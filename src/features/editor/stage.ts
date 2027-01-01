import { OUTPUT_PRESETS, type PresetId, type Size } from '@/rendering/scene';

/** S2: the poster sits 16 dp inside the stage area. */
export const STAGE_MARGIN = 16;

/** The poster's on-screen box (view points) and the preset-pixel → view scale. */
export type StageBox = { x: number; y: number; width: number; height: number; scale: number };

/** Largest box with the preset's exact ratio inside `area` minus margins, centred. */
export function fitStage(preset: PresetId, area: Size, margin = STAGE_MARGIN): StageBox {
  const canvas = OUTPUT_PRESETS[preset];
  const availW = Math.max(0, area.width - 2 * margin);
  const availH = Math.max(0, area.height - 2 * margin);
  const scale = Math.min(availW / canvas.width, availH / canvas.height);
  const width = canvas.width * scale;
  const height = canvas.height * scale;
  return { x: (area.width - width) / 2, y: (area.height - height) / 2, width, height, scale };
}

/** A point in stage-area view coordinates as canvas-relative [0, 1] coordinates. */
export function toCanvasPoint(stage: StageBox, p: { x: number; y: number }): { x: number; y: number } {
  return { x: (p.x - stage.x) / stage.width, y: (p.y - stage.y) / stage.height };
}
