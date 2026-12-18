/** Mechanical class data (SRD 5.1 / SRD 5.2, CC-BY-4.0) that Open5e does not structure. */
type Ab = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
type HD = 6 | 8 | 10 | 12;
interface Meta {
  hitDie: HD;
  primaryAbility: Ab[];
  savingThrows: Ab[];
  skillChoices: { count: number; from: string[] };
  armorProficiencies: string[];
  weaponProficiencies: string[];
  spellcasting?: {
    ability: Ab;
    progression: 'full' | 'half' | 'third' | 'pact';
    preparation: 'known' | 'prepared';
    cantripsKnown?: number[];
    spellsKnown?: number[];
  };
  subclassLevel: number;
}

const ALL_SKILLS = [
  'acrobatics', 'animal-handling', 'arcana', 'athletics', 'deception', 'history', 'insight', 'intimidation',
  'investigation', 'medicine', 'nature', 'perception', 'performance', 'persuasion', 'religion', 'sleight-of-hand',
  'stealth', 'survival',
];

/** Expands breakpoints {1:2, 4:3, 10:4} into a 20-entry table. */
export function table(points: Record<number, number>): number[] {
  const out: number[] = [];
  let cur = 0;
  for (let l = 1; l <= 20; l++) {
    if (points[l] !== undefined) cur = points[l];
    out.push(cur);
  }
  return out;
}

const C_2_3_4 = table({ 1: 2, 4: 3, 10: 4 });
const C_3_4_5 = table({ 1: 3, 4: 4, 10: 5 });
const C_4_5_6 = table({ 1: 4, 4: 5, 10: 6 });

export const CLASS_META: Record<string, Meta> = {
  barbarian: {
    hitDie: 12, primaryAbility: ['str'], savingThrows: ['str', 'con'],
    skillChoices: { count: 2, from: ['animal-handling', 'athletics', 'intimidation', 'nature', 'perception', 'survival'] },
    armorProficiencies: ['light', 'medium', 'shield'], weaponProficiencies: ['simple', 'martial'], subclassLevel: 3,
  },
  bard: {
    hitDie: 8, primaryAbility: ['cha'], savingThrows: ['dex', 'cha'], skillChoices: { count: 3, from: ALL_SKILLS },
    armorProficiencies: ['light'], weaponProficiencies: ['simple', 'hand crossbow', 'longsword', 'rapier', 'shortsword'],
    spellcasting: {
      ability: 'cha', progression: 'full', preparation: 'known', cantripsKnown: C_2_3_4,
      spellsKnown: [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
    },
    subclassLevel: 3,
  },
  cleric: {
    hitDie: 8, primaryAbility: ['wis'], savingThrows: ['wis', 'cha'],
    skillChoices: { count: 2, from: ['history', 'insight', 'medicine', 'persuasion', 'religion'] },
    armorProficiencies: ['light', 'medium', 'shield'], weaponProficiencies: ['simple'],
    spellcasting: { ability: 'wis', progression: 'full', preparation: 'prepared', cantripsKnown: C_3_4_5 },
    subclassLevel: 1,
  },
  druid: {
    hitDie: 8, primaryAbility: ['wis'], savingThrows: ['int', 'wis'],
    skillChoices: { count: 2, from: ['arcana', 'animal-handling', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival'] },
    armorProficiencies: ['light', 'medium', 'shield'], weaponProficiencies: ['club', 'dagger', 'dart', 'javelin', 'mace', 'quarterstaff', 'scimitar', 'sickle', 'sling', 'spear'],
    spellcasting: { ability: 'wis', progression: 'full', preparation: 'prepared', cantripsKnown: C_2_3_4 },
    subclassLevel: 2,
  },
  fighter: {
    hitDie: 10, primaryAbility: ['str', 'dex'], savingThrows: ['str', 'con'],
    skillChoices: { count: 2, from: ['acrobatics', 'animal-handling', 'athletics', 'history', 'insight', 'intimidation', 'perception', 'survival'] },
    armorProficiencies: ['light', 'medium', 'heavy', 'shield'], weaponProficiencies: ['simple', 'martial'], subclassLevel: 3,
  },
  monk: {
    hitDie: 8, primaryAbility: ['dex', 'wis'], savingThrows: ['str', 'dex'],
    skillChoices: { count: 2, from: ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth'] },
    armorProficiencies: [], weaponProficiencies: ['simple', 'shortsword'], subclassLevel: 3,
  },
  paladin: {
    hitDie: 10, primaryAbility: ['str', 'cha'], savingThrows: ['wis', 'cha'],
    skillChoices: { count: 2, from: ['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion'] },
    armorProficiencies: ['light', 'medium', 'heavy', 'shield'], weaponProficiencies: ['simple', 'martial'],
    spellcasting: { ability: 'cha', progression: 'half', preparation: 'prepared' },
    subclassLevel: 3,
  },
  ranger: {
    hitDie: 10, primaryAbility: ['dex', 'wis'], savingThrows: ['str', 'dex'],
    skillChoices: { count: 3, from: ['animal-handling', 'athletics', 'insight', 'investigation', 'nature', 'perception', 'stealth', 'survival'] },
    armorProficiencies: ['light', 'medium', 'shield'], weaponProficiencies: ['simple', 'martial'],
    spellcasting: { ability: 'wis', progression: 'half', preparation: 'known', spellsKnown: [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11] },
    subclassLevel: 3,
  },
  rogue: {
    hitDie: 8, primaryAbility: ['dex'], savingThrows: ['dex', 'int'],
    skillChoices: { count: 4, from: ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'performance', 'persuasion', 'sleight-of-hand', 'stealth'] },
    armorProficiencies: ['light'], weaponProficiencies: ['simple', 'hand crossbow', 'longsword', 'rapier', 'shortsword'], subclassLevel: 3,
  },
  sorcerer: {
    hitDie: 6, primaryAbility: ['cha'], savingThrows: ['con', 'cha'],
    skillChoices: { count: 2, from: ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'] },
    armorProficiencies: [], weaponProficiencies: ['dagger', 'dart', 'sling', 'quarterstaff', 'light crossbow'],
    spellcasting: {
      ability: 'cha', progression: 'full', preparation: 'known', cantripsKnown: C_4_5_6,
      spellsKnown: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15],
    },
    subclassLevel: 1,
  },
  warlock: {
    hitDie: 8, primaryAbility: ['cha'], savingThrows: ['wis', 'cha'],
    skillChoices: { count: 2, from: ['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion'] },
    armorProficiencies: ['light'], weaponProficiencies: ['simple'],
    spellcasting: {
      ability: 'cha', progression: 'pact', preparation: 'known', cantripsKnown: C_2_3_4,
      spellsKnown: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
    },
    subclassLevel: 1,
  },
  wizard: {
    hitDie: 6, primaryAbility: ['int'], savingThrows: ['int', 'wis'],
    skillChoices: { count: 2, from: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'religion'] },
    armorProficiencies: [], weaponProficiencies: ['dagger', 'dart', 'sling', 'quarterstaff', 'light crossbow'],
    spellcasting: { ability: 'int', progression: 'full', preparation: 'prepared', cantripsKnown: C_3_4_5 },
    subclassLevel: 2,
  },
};

const FULL_2024 = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22];
const HALF_2024 = [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15];

/** SRD 5.2 differences: subclass at 3, prepared-spell counts as a fixed table, some saves/skills changed. */
const OVERRIDES_2024: Record<string, (m: Meta) => Meta> = {
  bard: (m) => ({ ...m, spellcasting: { ...m.spellcasting!, preparation: 'prepared', spellsKnown: FULL_2024 } }),
  cleric: (m) => ({ ...m, spellcasting: { ...m.spellcasting!, spellsKnown: FULL_2024 } }),
  druid: (m) => ({ ...m, spellcasting: { ...m.spellcasting!, spellsKnown: FULL_2024 } }),
  paladin: (m) => ({ ...m, spellcasting: { ...m.spellcasting!, spellsKnown: HALF_2024 } }),
  ranger: (m) => ({ ...m, spellcasting: { ...m.spellcasting!, preparation: 'prepared', spellsKnown: HALF_2024 } }),
  sorcerer: (m) => ({ ...m, spellcasting: { ...m.spellcasting!, preparation: 'prepared', spellsKnown: [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22] } }),
  warlock: (m) => ({ ...m, spellcasting: { ...m.spellcasting!, preparation: 'prepared' } }),
  wizard: (m) => ({ ...m, spellcasting: { ...m.spellcasting!, spellsKnown: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25] } }),
};

export function metaFor(className: string, edition: '2014' | '2024'): Meta | undefined {
  const key = className.toLowerCase();
  const base = CLASS_META[key];
  if (!base) return undefined;
  if (edition === '2014') return base;
  const m = { ...base, subclassLevel: 3 };
  return OVERRIDES_2024[key] ? OVERRIDES_2024[key](m) : m;
}
