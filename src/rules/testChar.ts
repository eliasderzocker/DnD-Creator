import type { Character } from '../model/types';
import { StorySchema } from '../model/schema';

export function testChar(over: Partial<Character> = {}): Character {
  return {
    id: 't', name: 'Test', edition: '2014', alignment: '', abilityMethod: 'manual',
    baseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    bonuses: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    classes: [], skillProficiencies: [], featIds: [], spellIds: [], inventory: [],
    story: StorySchema.parse({}), notes: '', createdAt: 0, ...over,
  };
}
