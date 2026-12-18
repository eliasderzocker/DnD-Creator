import { create } from 'zustand';
import { useCharacters } from '../../store/characters';
import { useSettings, allPacks, enabledPacks } from '../../store/settings';
import type { Character, EntityKind, EntityOf, Pack } from '../../model/types';
import { getOptions } from '../../packs/query';

export const useUi = create<{ showAllEditions: boolean; toggle: () => void }>((set) => ({
  showAllEditions: false,
  toggle: () => set((s) => ({ showAllEditions: !s.showAllEditions })),
}));

export function useBuilder(fallback: Character) {
  const c = useCharacters((s) => s.characters.find((x) => x.id === fallback.id)) ?? fallback;
  const updateStore = useCharacters((s) => s.update);
  const settings = useSettings();
  const showAll = useUi((s) => s.showAllEditions);
  const packs = allPacks(settings);
  const enabled = enabledPacks(settings);
  const offered: Pack[] = showAll ? enabled : enabled.filter((p) => p.edition === c.edition);
  const update = (patch: Partial<Character>) => updateStore(c.id, patch);
  const options = <K extends EntityKind>(kind: K): EntityOf<K>[] => getOptions(kind, offered);
  const isEnabled = (packId: string) => settings.enabledPackIds.includes(packId);
  return { c, update, packs, offered, options, isEnabled, showAll };
}
