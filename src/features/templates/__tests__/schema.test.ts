import { parseTemplate, sceneFromTemplate, TemplateError, type Template } from '../schema';

/** A minimal valid template with a rounded photo placeholder between decorative layers. */
const valid = (): Record<string, unknown> => ({
  schemaVersion: 1,
  id: 'sample-001',
  revision: 1,
  name: 'Sample',
  category: 'poetry',
  tags: ['urdu'],
  kind: 'image',
  aspectRatio: '4:5',
  supportedPresets: ['4:5'],
  backgroundColor: '#EFE3CBFF',
  mediaSlots: [
    { id: 'photo1', type: 'image', required: false, fit: 'cover', rect: { x: 0.1, y: 0.1, w: 0.8, h: 0.5 }, mask: { shape: 'roundedRect', radiusRel: 0.05 } },
  ],
  layers: [
    { id: 'backing', type: 'solid', rect: { x: 0.05, y: 0.05, w: 0.9, h: 0.6 }, color: '#00000022' },
    { id: 'photo', type: 'photo', slotId: 'photo1' },
    { id: 'frame', type: 'image', rect: { x: 0.08, y: 0.08, w: 0.84, h: 0.54 }, src: 'frame.png' },
    { id: 'quote', type: 'text', editable: true, defaultText: 'یہ دل بھی کیا چیز ہے!', fontId: 'noto-nastaliq-urdu', direction: 'rtl', align: 'center', color: '#2A2118FF', fontSizeRel: 0.06, rect: { x: 0.08, y: 0.7, w: 0.84, h: 0.2 }, maxLines: 2 },
  ],
});

function errorOf(input: unknown): string {
  try {
    parseTemplate(input);
  } catch (e) {
    expect(e).toBeInstanceOf(TemplateError);
    return (e as Error).message;
  }
  throw new Error('expected the template to be rejected');
}

function mutate(fn: (t: any) => void): Record<string, unknown> {
  const t = valid();
  fn(t);
  return t;
}

describe('parseTemplate', () => {
  test('accepts a valid template and applies defaults', () => {
    const t: Template = parseTemplate(valid());
    expect(t.layers).toHaveLength(4);
    const frame = t.layers[2];
    expect(frame.type === 'image' && frame.opacity).toBe(1);
    const solid = t.layers[0];
    expect(solid.type === 'solid' && solid.shape).toEqual({ shape: 'rect' });
  });

  test('accepts a template without a photo placeholder', () => {
    expect(() => parseTemplate(mutate((t) => { t.mediaSlots = []; t.layers.splice(1, 1); }))).not.toThrow();
  });

  test.each([
    ['unknown layer type', (t: any) => (t.layers[0].type = 'sticker'), 'layers.0'],
    ['out-of-bounds rect', (t: any) => (t.layers[3].rect.w = 0.95), 'layers.3.rect'],
    ['negative rect origin', (t: any) => (t.mediaSlots[0].rect.x = -0.1), 'mediaSlots.0.rect'],
    ['unknown font', (t: any) => (t.layers[3].fontId = 'comic-sans'), 'layers.3.fontId'],
    ['photo layer referencing a missing slot', (t: any) => (t.layers[1].slotId = 'nope'), 'layers.1.slotId'],
    ['more than one media slot', (t: any) => t.mediaSlots.push({ ...t.mediaSlots[0], id: 'photo2' }), 'mediaSlots'],
    ['unknown mask shape', (t: any) => (t.mediaSlots[0].mask = { shape: 'star' }), 'mediaSlots.0.mask'],
    ['slot without a photo layer', (t: any) => t.layers.splice(1, 1), 'mediaSlots.0'],
    ['duplicate ids', (t: any) => (t.layers[2].id = 'backing'), 'layers.2.id'],
    ['non-RGBA colour', (t: any) => (t.backgroundColor = '#FFF'), 'backgroundColor'],
    ['unsupported aspect ratio', (t: any) => (t.aspectRatio = '3:2'), 'aspectRatio'],
    ['aspect ratio not among supported presets', (t: any) => (t.supportedPresets = ['9:16']), 'supportedPresets'],
    ['video kind in V1', (t: any) => (t.kind = 'video'), 'kind'],
    ['more than three text layers', (t: any) => t.layers.push(...[1, 2, 3].map((i) => ({ ...t.layers[3], id: `q${i}` }))), 'layers'],
    ['default text over 200 graphemes', (t: any) => (t.layers[3].defaultText = 'ا'.repeat(201)), 'layers.3.defaultText'],
    ['unknown field', (t: any) => (t.layers[0].blend = 'multiply'), 'layers.0'],
  ])('rejects %s, naming the field', (_label, change, path) => {
    const message = errorOf(mutate(change));
    expect(message).toContain(path);
  });
});

describe('sceneFromTemplate', () => {
  test('builds an editable scene: empty slot, layers in order, asset keys per template', () => {
    const scene = sceneFromTemplate(parseTemplate(valid()));
    expect(scene.preset).toBe('4:5');
    expect(scene.backgroundColor).toBe('#EFE3CBFF');
    expect(scene.slots).toEqual([{ id: 'photo1', rect: { x: 0.1, y: 0.1, w: 0.8, h: 0.5 }, mask: { shape: 'roundedRect', radiusRel: 0.05 }, defaultFit: 'cover', photo: null }]);
    expect(scene.layers.map((l) => l.type)).toEqual(['solid', 'photo', 'image', 'text']);
    const image = scene.layers[2];
    expect(image.type === 'image' && image.asset).toBe('sample-001/frame.png');
    const text = scene.layers[3];
    expect(text).toMatchObject({ type: 'text', text: 'یہ دل بھی کیا چیز ہے!', opacity: 1, locked: false, editable: true, maxLines: 2 });
  });

  test('uses another supported preset when asked, and refuses an unsupported one', () => {
    const t = parseTemplate(mutate((x) => (x.supportedPresets = ['4:5', '1:1'])));
    expect(sceneFromTemplate(t, '1:1').preset).toBe('1:1');
    expect(() => sceneFromTemplate(t, '16:9')).toThrow('16:9');
  });
});
