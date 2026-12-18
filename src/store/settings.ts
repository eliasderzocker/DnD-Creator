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
  /** Returns an error message if the pack could not be stored (state is rolled back). */
  addPack: (p: Pack) => string | null;
  removePack: (id: string) => void;
  setApiKey: (k: string) => void;
  setModel: (m: string) => void;
}

export const DEFAULT_MODEL = 'claude-opus-5-5';

export const useSettings = create<SettingsState>()(
  persist(
    (set, get) => ({
      enabledPackIds: ['srd-5.1', 'srd-5.2'],
      importedPacks: [],
      apiKey: '',
      model: DEFAULT_MODEL,
      togglePack: (id) =>
        set((s) => ({
          enabledPackIds: s.enabledPackIds.includes(id) ? s.enabledPackIds.filter((x) => x !== id) : [...s.enabledPackIds, id],
        })),
      addPack: (p) => {
        const prev = { importedPacks: get().importedPacks, enabledPackIds: get().enabledPackIds };
        try {
          set((s) => ({
            importedPacks: [...s.importedPacks.filter((x) => x.id !== p.id), p],
            enabledPackIds: [...new Set([...s.enabledPackIds, p.id])],
          }));
          return null;
        } catch (e) {
          set(prev);
          const quota = e instanceof DOMException && (e.name === 'QuotaExceededError' || e.code === 22);
          return quota
            ? `Paket "${p.name}" ist zu gross für den Browser-Speicher. Teile es in kleinere Pakete auf oder entferne nicht benötigte Pakete.`
            : `Paket konnte nicht gespeichert werden: ${(e as Error).message}`;
        }
      },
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
