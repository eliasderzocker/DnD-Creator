import type { Ability, Skill } from '../../model/types';

export const ABILITY_LABEL: Record<Ability, string> = { str: 'STR', dex: 'DEX', con: 'CON', int: 'INT', wis: 'WIS', cha: 'CHA' };
export const ABILITY_NAME_DE: Record<Ability, string> = { str: 'Stärke', dex: 'Geschicklichkeit', con: 'Konstitution', int: 'Intelligenz', wis: 'Weisheit', cha: 'Charisma' };
export const SKILL_LABEL: Record<Skill, string> = {
  acrobatics: 'Acrobatics', 'animal-handling': 'Animal Handling', arcana: 'Arcana', athletics: 'Athletics', deception: 'Deception',
  history: 'History', insight: 'Insight', intimidation: 'Intimidation', investigation: 'Investigation', medicine: 'Medicine',
  nature: 'Nature', perception: 'Perception', performance: 'Performance', persuasion: 'Persuasion', religion: 'Religion',
  'sleight-of-hand': 'Sleight of Hand', stealth: 'Stealth', survival: 'Survival',
};
