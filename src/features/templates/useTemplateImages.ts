import type { SkImage } from '@shopify/react-native-skia';
import { Asset } from 'expo-asset';
import { useEffect, useState } from 'react';

import { loadSkImage } from '@/media/pickPhoto';

import { imageModules, templateById } from './registry';

/** Decodes a template's bundled artwork for the renderer, keyed as SceneResources.images. */
export async function loadTemplateImages(templateId: string): Promise<Record<string, SkImage>> {
  const entry = templateById(templateId);
  if (!entry) return {};
  const loaded = await Promise.all(
    Object.entries(imageModules(entry)).map(async ([key, mod]) => {
      const asset = Asset.fromModule(mod);
      await asset.downloadAsync();
      return [key, await loadSkImage(asset.localUri ?? asset.uri)] as const;
    }),
  );
  return Object.fromEntries(loaded);
}

export type TemplateImages = { images: Record<string, SkImage>; error: Error | null };

export function useTemplateImages(templateId: string | null): TemplateImages {
  const [state, setState] = useState<TemplateImages & { id: string | null }>({ id: null, images: {}, error: null });
  useEffect(() => {
    if (!templateId) return;
    let live = true;
    loadTemplateImages(templateId)
      .then((images) => live && setState({ id: templateId, images, error: null }))
      .catch((error: Error) => live && setState({ id: templateId, images: {}, error }));
    return () => {
      live = false;
    };
  }, [templateId]);
  return state.id === templateId ? state : { images: {}, error: null };
}
