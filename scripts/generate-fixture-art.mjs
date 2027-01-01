#!/usr/bin/env node
/**
 * Generates the original decorative artwork for the M1 fixture templates (no third-party assets).
 * Deterministic: re-running produces identical PNGs. Uses the canvaskit-wasm already bundled with
 * @shopify/react-native-skia. Run: node scripts/generate-fixture-art.mjs
 */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const CanvasKitInit = require('canvaskit-wasm/bin/full/canvaskit');
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'templates');

const INK = '#2A2118';
const MARIGOLD = '#F2A60C';
const PAPER = '#F6F1E7';

const CK = await CanvasKitInit({});

function paint({ color, stroke, width = 1, alpha = 1 }) {
  const p = new CK.Paint();
  p.setAntiAlias(true);
  p.setColor(CK.parseColorString(color));
  p.setAlphaf(alpha);
  if (stroke) {
    p.setStyle(CK.PaintStyle.Stroke);
    p.setStrokeWidth(width);
  }
  return p;
}

function render(file, width, height, draw) {
  const surface = CK.MakeSurface(width, height);
  const canvas = surface.getCanvas();
  canvas.clear(CK.TRANSPARENT);
  draw(canvas, width, height);
  surface.flush();
  const bytes = surface.makeImageSnapshot().encodeToBytes();
  writeFileSync(join(root, file), bytes);
  surface.delete();
  console.log(`${file} ${width}×${height} ${bytes.length} bytes`);
}

function diamond(canvas, cx, cy, r, p) {
  const builder = new CK.PathBuilder();
  builder.moveTo(cx, cy - r);
  builder.lineTo(cx + r, cy);
  builder.lineTo(cx, cy + r);
  builder.lineTo(cx - r, cy);
  builder.close();
  const path = builder.detachAndDelete();
  canvas.drawPath(path, p);
  path.delete();
}

// F-rounded frame: drawn above a rounded photo slot. The frame rect is 0.8 × 0.532 of a 1080×1350
// canvas (864 × 718 px) and the slot sits 21.6 px inside it, so the lines are concentric with the
// slot's 43.2 px corner radius. Diamonds straddle the slot's top and bottom edges (drawn over the photo).
render('f-rounded/frame.png', 864, 718, (c, w, h) => {
  const inset = (d) => CK.RRectXY(CK.XYWHRect(d, d, w - 2 * d, h - 2 * d), 64.8 - d, 64.8 - d);
  c.drawRRect(inset(8), paint({ color: INK, stroke: true, width: 5 }));
  c.drawRRect(inset(15), paint({ color: INK, stroke: true, width: 1.5, alpha: 0.7 }));
  const gold = paint({ color: MARIGOLD });
  const edge = paint({ color: INK, stroke: true, width: 2 });
  for (const y of [21.6, h - 21.6]) {
    diamond(c, w / 2, y, 20, gold);
    diamond(c, w / 2, y, 20, edge);
    diamond(c, w / 2 - 34, y, 6, gold);
    diamond(c, w / 2 + 34, y, 6, gold);
  }
});

// F-circle backing: a 12-lobed rosette behind the circular slot (648 × 648 px).
render('f-circle/backing.png', 648, 648, (c, w) => {
  const cx = w / 2;
  const lobes = 12;
  const builder = new CK.PathBuilder();
  for (let i = 0; i <= lobes * 32; i++) {
    const a = (i / (lobes * 32)) * Math.PI * 2;
    const r = 300 + 24 * Math.cos(a * lobes);
    const x = cx + r * Math.sin(a);
    const y = cx - r * Math.cos(a);
    if (i === 0) builder.moveTo(x, y);
    else builder.lineTo(x, y);
  }
  builder.close();
  const path = builder.detachAndDelete();
  c.drawPath(path, paint({ color: MARIGOLD }));
  c.drawPath(path, paint({ color: INK, stroke: true, width: 3 }));
  c.drawCircle(cx, cx, 286, paint({ color: INK, stroke: true, width: 1.5, alpha: 0.6 }));
  path.delete();
});

// F-circle ring: drawn above the photo. Its band (radius 263–277 px) overlaps the photo circle
// (radius 270 px), with dots outside it (594 × 594 px image, centred on the slot).
render('f-circle/ring.png', 594, 594, (c, w) => {
  const cx = w / 2;
  c.drawCircle(cx, cx, 270, paint({ color: PAPER, stroke: true, width: 14 }));
  c.drawCircle(cx, cx, 270, paint({ color: INK, stroke: true, width: 2 }));
  const dot = paint({ color: PAPER });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    c.drawCircle(cx + 288 * Math.sin(a), cx - 288 * Math.cos(a), 4, dot);
  }
});
