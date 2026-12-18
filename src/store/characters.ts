import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Character, Edition } from '../model/types';
import { StorySchema } from '../model/schema';

export function newCharacter(edition: Edition): Character {
  return {
    id: crypto.randomUUID(), name: 'Neuer Charakter', edition, alignment: '', abilityMethod: 'pointbuy',
    baseScores: { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 },
    bonuses: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    classes: [], skillProficiencies: [], featIds: [], spellIds: [], inventory: [],
    story: StorySchema.parse({}), notes: '', createdAt: Date.now(),
  };
}

interface CharactersState {
  characters: Character[];
  create: (edition: Edition) => string;
  add: (c: Character) => void;
  update: (id: string, patch: Partial<Character>) => void;
  remove: (id: string) => void;
}

export const useCharacters = create<CharactersState>()(
  persist(
    (set) => ({
      characters: [],
      create: (edition) => {
        const c = newCharacter(edition);
        set((s) => ({ characters: [...s.characters, c] }));
        return c.id;
      },
      add: (c) => set((s) => ({ characters: [...s.characters.filter((x) => x.id !== c.id), c] })),
      update: (id, patch) => set((s) => ({ characters: s.characters.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
      remove: (id) => set((s) => ({ characters: s.characters.filter((c) => c.id !== id) })),
    }),
    { name: 'dndc-characters' },
  ),
);
