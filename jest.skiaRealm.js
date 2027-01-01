/**
 * Test-environment shim only. Skia's Jest environment loads CanvasKit in the outer Node realm, and
 * CanvasKit type-checks gradient colour arrays with `instanceof`, which fails for arrays created
 * inside the test sandbox. The app and the browser have a single realm and need nothing. This copies
 * the colours into the outer realm's Float32Array before they reach CanvasKit.
 */
const CanvasKit = global.CanvasKit;
const OuterFloat32Array = CanvasKit.HEAPF32.constructor;
const original = CanvasKit.Shader.MakeLinearGradient;
CanvasKit.Shader.MakeLinearGradient = function (start, end, colors, ...rest) {
  const flat = new OuterFloat32Array(colors.length * 4);
  colors.forEach((color, i) => {
    for (let c = 0; c < 4; c++) flat[i * 4 + c] = color[c];
  });
  return original.call(this, start, end, flat, ...rest);
};
