import { assetKey, parseTemplate, type Template } from './schema';

/** A bundled template and the Metro modules of its image files, keyed by file name. */
export type TemplateEntry = { template: Template; files: Record<string, number> };

/**
 * Static registry of bundled templates (PRD §6: generated at build time; hand-listed while the
 * catalog is four fixtures). Each entry is validated when the module loads, and tests validate
 * every entry and its asset files, so an invalid template never reaches the editor.
 */
const RAW: { json: unknown; files: Record<string, number> }[] = [
  { json: require('../../../assets/templates/f-full/template.json'), files: {} },
  {
    json: require('../../../assets/templates/f-rounded/template.json'),
    files: { 'frame.png': require('../../../assets/templates/f-rounded/frame.png') },
  },
  {
    json: require('../../../assets/templates/f-circle/template.json'),
    files: {
      'backing.png': require('../../../assets/templates/f-circle/backing.png'),
      'ring.png': require('../../../assets/templates/f-circle/ring.png'),
    },
  },
  { json: require('../../../assets/templates/f-text/template.json'), files: {} },
];

export const TEMPLATES: TemplateEntry[] = RAW.map(({ json, files }, i) => ({
  template: parseTemplate(json, `template #${i + 1}`),
  files,
}));

export function templateById(id: string): TemplateEntry | undefined {
  return TEMPLATES.find((e) => e.template.id === id);
}

/** Image modules the template's scene needs, keyed by SceneResources.images key. */
export function imageModules(entry: TemplateEntry): Record<string, number> {
  const modules: Record<string, number> = {};
  for (const layer of entry.template.layers) {
    if (layer.type !== 'image') continue;
    const mod = entry.files[layer.src];
    if (mod === undefined) throw new Error(`${entry.template.id}: no bundled file ${layer.src}`);
    modules[assetKey(entry.template.id, layer.src)] = mod;
  }
  return modules;
}
