import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Pack } from '../model/types';
import { loadBundledPacks } from '../packs/registry';

export interface SettingsState {
  enabledPackIds: string[];
  importedPacks: Pack[];
  apiKey: string;
  model: string;
  togglePack: (id: string) => void;
  addPack: (p: Pack) => void;
  removePack: (id: string) => void;
  setApiKey: (k: string) => void;
  setModel: (m: string) => void;
}

export const DEFAULT_MODEL = 'claude-sonnet-5-5';

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      enabledPackIds: ['srd-5.1', 'srd-5.2'],
      importedPacks: [],
      apiKey: '',
      model: DEFAULT_MODEL,
      togglePack: (id) =>
        set((s) => ({
          enabledPackIds: s.enabledPackIds.includes(id) ? s.enabledPackIds.filter((x) => x !== id) : [...s.enabledPackIds, id],
        })),
      addPack: (p) =>
        set((s) => ({
          importedPacks: [...s.importedPacks.filter((x) => x.id !== p.id), p],
          enabledPackIds: [...new Set([...s.enabledPackIds, p.id])],
        })),
      removePack: (id) =>
        set((s) => ({
          importedPacks: s.importedPacks.filter((x) => x.id !== id),
          enabledPackIds: s.enabledPackIds.filter((x) => x !== id),
        })),
      setApiKey: (apiKey) => set({ apiKey }),
      setModel: (model) => set({ model }),
    }),
    { name: 'dndc-settings' },
  ),
);

/** All known packs (bundled + imported) – used for looking up a character's existing choices. */
export const allPacks = (s: Pick<SettingsState, 'importedPacks'>): Pack[] => [...loadBundledPacks(), ...s.importedPacks];
/** Packs the user enabled – used for offering new choices. */
export const enabledPacks = (s: Pick<SettingsState, 'importedPacks' | 'enabledPackIds'>): Pack[] =>
  allPacks(s).filter((p) => s.enabledPackIds.includes(p.id));
