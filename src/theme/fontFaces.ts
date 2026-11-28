// Each face is imported on its own: a package root pulls in every weight and italic (several MB).
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Lora_400Regular } from '@expo-google-fonts/lora/400Regular';
import { Lora_500Medium } from '@expo-google-fonts/lora/500Medium';
import { Lora_600SemiBold } from '@expo-google-fonts/lora/600SemiBold';
import { Lora_700Bold } from '@expo-google-fonts/lora/700Bold';
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { SpaceGrotesk_400Regular } from '@expo-google-fonts/space-grotesk/400Regular';
import { SpaceGrotesk_500Medium } from '@expo-google-fonts/space-grotesk/500Medium';
import { SpaceGrotesk_600SemiBold } from '@expo-google-fonts/space-grotesk/600SemiBold';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import * as Font from 'expo-font';
import type { FontFamilyId } from './tokens';

/** Font files per family. Only the chosen family is loaded into memory; the others stay on disk. */
export const FACES: Record<Exclude<FontFamilyId, 'system'>, Record<string, number>> = {
  inter: { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold },
  manrope: { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold },
  grotesk: { SpaceGrotesk_400Regular, SpaceGrotesk_500Medium, SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold },
  serif: { Lora_400Regular, Lora_500Medium, Lora_600SemiBold, Lora_700Bold },
};

const loading = new Map<FontFamilyId, Promise<void>>();

export function isFamilyLoaded(id: FontFamilyId): boolean {
  if (id === 'system') return true;
  return Object.keys(FACES[id]).every((name) => Font.isLoaded(name));
}

/** Loads a family once. Never rejects: on failure the caller keeps using the fallback face. */
export function loadFamily(id: FontFamilyId): Promise<void> {
  if (id === 'system' || isFamilyLoaded(id)) return Promise.resolve();
  let p = loading.get(id);
  if (!p) {
    p = Font.loadAsync(FACES[id]).catch(() => {
      loading.delete(id);
    });
    loading.set(id, p);
  }
  return p;
}

export function loadAllFamilies(): Promise<void> {
  return Promise.all((Object.keys(FACES) as FontFamilyId[]).map(loadFamily)).then(() => undefined);
}
