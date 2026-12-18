import type { Ability, Character, ClassDef, Item, Pack, Scores, Skill, Species, Background } from '../model/types';
import { ABILITIES, SKILLS } from '../model/schema';
import { findEntity } from '../packs/query';
import { mod, proficiencyBonus } from './abilities';
import { spellSlots, type SlotInfo } from './spells';

export const SKILL_ABILITY: Record<Skill, Ability> = {
  acrobatics: 'dex', 'animal-handling': 'wis', arcana: 'int', athletics: 'str', deception: 'cha', history: 'int',
  insight: 'wis', intimidation: 'cha', investigation: 'int', medicine: 'wis', nature: 'int', perception: 'wis',
  performance: 'cha', persuasion: 'cha', religion: 'int', 'sleight-of-hand': 'dex', stealth: 'dex', survival: 'wis',
};

export interface DerivedStats {
  level: number;
  scores: Scores;
  mods: Scores;
  profBonus: number;
  maxHp: number;
  ac: number;
  initiative: number;
  speed: number;
  saves: Scores;
  saveProficiencies: Ability[];
  skills: Record<Skill, number>;
  skillProficiencies: Skill[];
  passivePerception: number;
  spellcastingAbility?: Ability;
  spellSaveDc?: number;
  spellAttack?: number;
  spellSlots: number[];
  pactSlots?: SlotInfo['pact'];
  missing: string[];
}

export const characterLevel = (c: Character) => Math.max(1, c.classes.reduce((s, x) => s + x.level, 0));

export function totalScores(c: Character, packs: Pack[]): Scores {
  const species = findEntity('species', c.speciesId, packs) as Species | undefined;
  const out = {} as Scores;
  for (const a of ABILITIES) out[a] = c.baseScores[a] + (c.bonuses[a] ?? 0) + (species?.abilityBonuses[a] ?? 0);
  return out;
}

export function deriveStats(c: Character, packs: Pack[]): DerivedStats {
  const missing: string[] = [];
  const look = <T>(kind: Parameters<typeof findEntity>[0], id: string | undefined, label: string) => {
    if (!id) return undefined;
    const e = findEntity(kind, id, packs) as T | undefined;
    if (!e) missing.push(`${label}: ${id}`);
    return e;
  };
  const species = look<Species>('species', c.speciesId, 'Spezies');
  const background = look<Background>('backgrounds', c.backgroundId, 'Hintergrund');
  const classes = c.classes.map((cl) => ({ cl, def: look<ClassDef>('classes', cl.classId, 'Klasse') }));
  const items = c.inventory.filter((i) => i.equipped).map((i) => look<Item>('items', i.itemId, 'Gegenstand')).filter((x): x is Item => !!x);

  const scores = totalScores(c, packs);
  const mods = {} as Scores;
  for (const a of ABILITIES) mods[a] = mod(scores[a]);
  const level = characterLevel(c);
  const pb = proficiencyBonus(level);

  // Hit points: max die at first level of first class, average (die/2+1) afterwards.
  let maxHp = 0;
  classes.forEach(({ cl, def }, idx) => {
    const die = def?.hitDie ?? 8;
    for (let l = 1; l <= cl.level; l++) {
      const roll = idx === 0 && l === 1 ? die : die / 2 + 1;
      maxHp += Math.max(1, roll + mods.con);
    }
  });
  if (c.classes.length === 0) maxHp = Math.max(1, 8 + mods.con);

  // Armor class
  const armor = items.find((i) => i.type === 'armor' && i.armor);
  const shield = items.some((i) => i.type === 'shield') ? 2 : 0;
  let ac: number;
  if (armor?.armor) {
    const cap = armor.armor.dexCap;
    ac = armor.armor.base + (armor.armor.category === 'heavy' ? 0 : cap === null ? mods.dex : Math.min(mods.dex, cap));
  } else {
    ac = 10 + mods.dex;
    const names = classes.map((x) => x.def?.name.toLowerCase());
    if (names.includes('barbarian')) ac = Math.max(ac, 10 + mods.dex + mods.con);
    if (names.includes('monk') && !shield) ac = Math.max(ac, 10 + mods.dex + mods.wis);
  }
  ac += shield;

  const saveProficiencies = classes[0]?.def?.savingThrows ?? [];
  const saves = {} as Scores;
  for (const a of ABILITIES) saves[a] = mods[a] + (saveProficiencies.includes(a) ? pb : 0);

  const skillProficiencies = [...new Set<Skill>([...c.skillProficiencies, ...(background?.skillProficiencies ?? [])])];
  const skills = {} as Record<Skill, number>;
  for (const s of SKILLS) skills[s] = mods[SKILL_ABILITY[s]] + (skillProficiencies.includes(s) ? pb : 0);

  const caster = classes.find((x) => x.def?.spellcasting)?.def?.spellcasting;
  const slots = spellSlots(c, packs);

  return {
    level, scores, mods, profBonus: pb, maxHp, ac, initiative: mods.dex, speed: species?.speed ?? 30,
    saves, saveProficiencies, skills, skillProficiencies, passivePerception: 10 + skills.perception,
    spellcastingAbility: caster?.ability,
    spellSaveDc: caster ? 8 + pb + mods[caster.ability] : undefined,
    spellAttack: caster ? pb + mods[caster.ability] : undefined,
    spellSlots: slots.slots, pactSlots: slots.pact, missing,
  };
}
