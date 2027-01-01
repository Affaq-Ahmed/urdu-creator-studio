import { blankScene, newTextLayer } from '@/features/templates/blank';
import { templateById } from '@/features/templates/registry';
import { sceneFromTemplate } from '@/features/templates/schema';
import { textLayers } from '@/rendering/scene';

import { addText, placePhoto } from '../actions';
import { applyStageGesture, gestureTarget, HANDLE_SIZE, PAN_MIN_DISTANCE, TAP_MAX_DISTANCE } from '../stageGesture';
import { fitStage } from '../stage';

const stage = fitStage('9:16', { width: 400, height: 700 }); // poster 351.6 × 625 dp-ish
const withText = () => addText(blankScene('9:16'), { ...newTextLayer('t0'), rect: { x: 0.1, y: 0.6, w: 0.5, h: 0.1 } });
const viewPoint = (cx: number, cy: number) => ({ x: stage.x + cx * stage.width, y: stage.y + cy * stage.height });

describe('gestureTarget', () => {
  test('a drag starting on the selected text moves it; on its corner handle resizes it', () => {
    const s = withText();
    const sel = { kind: 'text', id: 't0' } as const;
    expect(gestureTarget(s, sel, stage, viewPoint(0.3, 0.65))).toEqual({ kind: 'move', id: 't0' });
    expect(gestureTarget(s, sel, stage, viewPoint(0.6, 0.7))).toEqual({ kind: 'resize', id: 't0' });
    // Handle target extends HANDLE_SIZE / 2 around the corner.
    const corner = viewPoint(0.6, 0.7);
    expect(gestureTarget(s, sel, stage, { x: corner.x + HANDLE_SIZE / 2 - 1, y: corner.y })).toEqual({ kind: 'resize', id: 't0' });
  });

  test('a drag on an unselected layer or empty area does nothing (select first)', () => {
    const s = withText();
    expect(gestureTarget(s, null, stage, viewPoint(0.3, 0.65))).toBeNull();
    expect(gestureTarget(s, { kind: 'text', id: 't0' }, stage, viewPoint(0.3, 0.2))).toBeNull();
  });

  test('with the photo selected, a drag inside its mask pans the photo', () => {
    const s = placePhoto(sceneFromTemplate(templateById('f-circle')!.template), 'photo1', { source: 'a', width: 400, height: 300 });
    const circleStage = fitStage('1:1', { width: 400, height: 400 });
    const p = { x: circleStage.x + 0.5 * circleStage.width, y: circleStage.y + 0.37 * circleStage.height };
    expect(gestureTarget(s, { kind: 'photo', slotId: 'photo1' }, circleStage, p)).toEqual({ kind: 'photo', slotId: 'photo1' });
    // Outside the circle (slot rect corner): nothing.
    const q = { x: circleStage.x + 0.26 * circleStage.width, y: circleStage.y + 0.13 * circleStage.height };
    expect(gestureTarget(s, { kind: 'photo', slotId: 'photo1' }, circleStage, q)).toBeNull();
  });
});

describe('applyStageGesture', () => {
  test('move converts view translation to canvas units and snaps to the centre within 8 dp', () => {
    const s = withText();
    const moved = applyStageGesture(s, { kind: 'move', id: 't0' }, { tx: stage.width * 0.05, ty: -stage.height * 0.1, scale: 1 }, stage);
    expect(textLayers(moved.scene)[0].rect.x).toBeCloseTo(0.15, 9);
    expect(textLayers(moved.scene)[0].rect.y).toBeCloseTo(0.5, 9);
    expect(moved.guides).toEqual({ vertical: false, horizontal: false });
    // Centre x lands 5 dp from the canvas centre: snaps.
    const near = applyStageGesture(s, { kind: 'move', id: 't0' }, { tx: stage.width * 0.15 + 5, ty: 0, scale: 1 }, stage);
    expect(textLayers(near.scene)[0].rect.x).toBeCloseTo(0.25, 9);
    expect(near.guides.vertical).toBe(true);
  });

  test('pinch on selected text scales the font from the gesture start', () => {
    const s = withText();
    const out = applyStageGesture(s, { kind: 'move', id: 't0' }, { tx: 0, ty: 0, scale: 1.5 }, stage);
    expect(textLayers(out.scene)[0].fontSizeRel).toBeCloseTo(textLayers(s)[0].fontSizeRel * 1.5, 9);
  });

  test('resize grows the box by the drag', () => {
    const s = withText();
    const out = applyStageGesture(s, { kind: 'resize', id: 't0' }, { tx: stage.width * 0.1, ty: stage.height * 0.05, scale: 1 }, stage);
    expect(textLayers(out.scene)[0].rect).toMatchObject({ x: 0.1, y: 0.6 });
    expect(textLayers(out.scene)[0].rect.w).toBeCloseTo(0.6, 9);
    expect(textLayers(out.scene)[0].rect.h).toBeCloseTo(0.15, 9);
  });

  test('photo pan is in slot units and zoom applies first, so the pan clamp uses the new zoom', () => {
    const s = placePhoto(blankScene('9:16'), 'photo1', { source: 'a', width: 1080, height: 1920 });
    // Same aspect as the slot: at zoom 1 there is no slack, at zoom 2 half a slot each way.
    const none = applyStageGesture(s, { kind: 'photo', slotId: 'photo1' }, { tx: 100, ty: 0, scale: 1 }, stage);
    expect(none.scene.slots[0].photo!.offsetX).toBe(0);
    const zoomed = applyStageGesture(s, { kind: 'photo', slotId: 'photo1' }, { tx: stage.width * 0.2, ty: 0, scale: 2 }, stage);
    expect(zoomed.scene.slots[0].photo!.scale).toBe(2);
    expect(zoomed.scene.slots[0].photo!.offsetX).toBeCloseTo(0.2, 9);
  });
});

test('a movement that starts a pan is too far to also count as a tap', () => {
  // Android's tap ignores distance unless set; the stage sets it so a short drag never selects.
  expect(TAP_MAX_DISTANCE).toBeGreaterThan(0);
  expect(TAP_MAX_DISTANCE).toBeLessThanOrEqual(PAN_MIN_DISTANCE);
});
