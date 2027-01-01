import { OUTPUT_PRESETS, type PresetId } from '@/rendering/scene';

import { fitStage, STAGE_MARGIN, toCanvasPoint } from '../stage';

const PRESETS = Object.keys(OUTPUT_PRESETS) as PresetId[];

describe.each(PRESETS)('%s (A1)', (preset) => {
  test.each([
    [390, 600],
    [390, 300],
    [1024, 700],
  ])('fits %i×%i with the exact ratio, inside the margins, centred', (width, height) => {
    const stage = fitStage(preset, { width, height });
    const { width: W, height: H } = OUTPUT_PRESETS[preset];
    expect(stage.width / stage.height).toBeCloseTo(W / H, 9);
    expect(stage.width).toBeLessThanOrEqual(width - 2 * STAGE_MARGIN + 1e-9);
    expect(stage.height).toBeLessThanOrEqual(height - 2 * STAGE_MARGIN + 1e-9);
    // One axis is constrained: it touches its margins.
    expect(Math.min(width - 2 * STAGE_MARGIN - stage.width, height - 2 * STAGE_MARGIN - stage.height)).toBeCloseTo(0, 9);
    expect(stage.x).toBeCloseTo((width - stage.width) / 2, 9);
    expect(stage.y).toBeCloseTo((height - stage.height) / 2, 9);
    expect(stage.scale).toBeCloseTo(stage.width / W, 12);
  });
});

test('view points map to canvas-relative points', () => {
  const stage = fitStage('1:1', { width: 400, height: 500 });
  expect(toCanvasPoint(stage, { x: stage.x, y: stage.y })).toEqual({ x: 0, y: 0 });
  const c = toCanvasPoint(stage, { x: stage.x + stage.width / 2, y: stage.y + stage.height / 2 });
  expect(c.x).toBeCloseTo(0.5, 12);
  expect(c.y).toBeCloseTo(0.5, 12);
});

test('a space smaller than the margins yields an empty stage, not a negative one', () => {
  const stage = fitStage('9:16', { width: 20, height: 20 });
  expect(stage.width).toBe(0);
  expect(stage.height).toBe(0);
});
