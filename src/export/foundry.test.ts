import { toFoundryActor } from './foundry';
import { loadBundledPacks } from '../packs/registry';
import { testChar } from '../rules/testChar';
import { StorySchema } from '../model/schema';

const packs = loadBundledPacks();
const srd = packs.find((p) => p.id === 'srd-5.1')!;
const spellId = (n: string) => srd.spells.find((s) => s.name === n)!.id;
const itemId = (n: string) => srd.items.find((s) => s.name === n)!.id;

const c = testChar({
  name: 'Mira', speciesId: 'srd_high-elf', backgroundId: 'srd_acolyte', alignment: 'Neutral Gut',
  classes: [{ classId: 'srd_wizard', level: 3, subclassId: 'srd_school-of-evocation' }],
  baseScores: { str: 8, dex: 14, con: 12, int: 15, wis: 12, cha: 10 },
  skillProficiencies: ['arcana', 'history'],
  spellIds: [spellId('Fire Bolt'), spellId('Magic Missile'), spellId('Shield')],
  inventory: [{ itemId: itemId('Dagger'), qty: 2, equipped: true }, { itemId: itemId('Leather Armor'), qty: 1, equipped: true }],
  story: StorySchema.parse({ ideals: 'Wissen', bonds: 'Meine Bibliothek', flaws: 'Neugier', origin: 'Hafenstadt', voiceNotes: 'leise' }),
});
const a = toFoundryActor(c, packs);
const items = a.items as Record<string, any>[];

it('creates a dnd5e character actor', () => {
  expect(a.type).toBe('character');
  expect(a.name).toBe('Mira');
  expect(a.system.abilities.int.value).toBe(16); // 15 + high elf +1
  expect(a.system.abilities.int.proficient).toBe(1);
  expect(a.system.abilities.str.proficient).toBe(0);
  expect(a.system.attributes.hp.max).toBe(6 + 1 + 2 * 5);
  expect(a.system.skills.arc.value).toBe(1);
  expect(a.system.skills.ins.value).toBe(1); // from background
  expect(a.system.skills.ath.value).toBe(0);
  expect(a.system.details.ideal).toBe('Wissen');
  expect(a.system.details.alignment).toBe('Neutral Gut');
  expect(a.system.details.biography.value).toContain('Hafenstadt');
  expect(a.flags['dnd-creator'].characterId).toBe(c.id);
});

it('exports one class item with levels, hit die and spellcasting', () => {
  const cls = items.filter((i) => i.type === 'class');
  expect(cls).toHaveLength(1);
  expect(cls[0].system).toMatchObject({ identifier: 'wizard', levels: 3, hd: { denomination: 'd6' }, spellcasting: { progression: 'full', ability: 'int' } });
  expect(items.find((i) => i.type === 'subclass')?.system.classIdentifier).toBe('wizard');
  expect(items.find((i) => i.type === 'race')?.name).toBe('High Elf (Elf)');
  expect(items.find((i) => i.type === 'background')?.name).toBe('Acolyte');
});

it('exports spells with level, school and components', () => {
  const mm = items.find((i) => i.name === 'Magic Missile')!;
  expect(mm.type).toBe('spell');
  expect(mm.system.level).toBe(1);
  expect(mm.system.school).toBe('evo');
  expect(mm.system.properties).toEqual(expect.arrayContaining(['vocal', 'somatic']));
  expect(mm.system.prepared).toBe(1);
  expect(items.find((i) => i.name === 'Fire Bolt')!.system.level).toBe(0);
});

it('exports weapons and armor', () => {
  const dagger = items.find((i) => i.name === 'Dagger')!;
  expect(dagger.type).toBe('weapon');
  expect(dagger.system.quantity).toBe(2);
  expect(dagger.system.equipped).toBe(true);
  expect(dagger.system.damage.base).toMatchObject({ number: 1, denomination: 4, types: ['piercing'] });
  expect(dagger.system.type.value).toBe('simpleM');
  const armor = items.find((i) => i.name === 'Leather Armor')!;
  expect(armor.type).toBe('equipment');
  expect(armor.system.armor.value).toBe(11);
  expect(armor.system.type.value).toBe('light');
});

it('emits dnd5e 4.x preparation data too, and pact mode for warlock spells', () => {
  const mm = items.find((i) => i.name === 'Magic Missile')!;
  expect(mm.system.preparation).toEqual({ mode: 'prepared', prepared: true });
  const w = testChar({ classes: [{ classId: 'srd_warlock', level: 1 }], spellIds: [spellId('Hellish Rebuke')] });
  const hex = (toFoundryActor(w, packs).items as Record<string, any>[]).find((i) => i.name === 'Hellish Rebuke')!;
  expect(hex.system.method).toBe('pact');
  expect(hex.system.preparation.mode).toBe('pact');
});
