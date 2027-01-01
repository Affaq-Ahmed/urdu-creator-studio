import { useFonts } from '@shopify/react-native-skia';
import { useMemo } from 'react';

import { useTemplateImages } from '@/features/templates/useTemplateImages';
import { missingResources, type SceneResources } from '@/rendering/drawScene';
import { FONT_SOURCES } from '@/rendering/fontSources';

import { useEditor } from './store';

/**
 * Everything the single renderer needs for the current poster: bundled fonts, the template's
 * artwork and the session's decoded photos. `missing` lists what is still loading; export waits
 * until it is empty so the file always matches the preview.
 */
export function useSceneResources(): { resources: SceneResources | null; missing: string[]; error: Error | null } {
  const fonts = useFonts(FONT_SOURCES);
  const templateId = useEditor((s) => s.templateId);
  const photos = useEditor((s) => s.photos);
  const scene = useEditor((s) => s.history.present);
  const { images, error } = useTemplateImages(templateId);
  const resources = useMemo(() => (fonts ? { fonts, images, photos } : null), [fonts, images, photos]);
  const missing = useMemo(
    () => (resources ? missingResources(scene, resources) : ['fonts']),
    [resources, scene],
  );
  return { resources, missing, error };
}
