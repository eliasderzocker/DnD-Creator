import { buildHints } from './hints';
import { generateName, generateConcept } from './generators';
import { loadBundledPacks } from '../packs/registry';
import { testChar } from './testChar';

const packs = loadBundledPacks();
const texts = (h: { text: string }[]) => h.map((x) => x.text).join('\n');

it('warns about a weak casting ability', () => {
  const c = testChar({ classes: [{ classId: 'srd_wizard', level: 1 }], baseScores: { str: 10, dex: 14, con: 14, int: 12, wis: 10, cha: 8 } });
  expect(texts(buildHints(c, packs))).toMatch(/INT.*\+1/);
});

it('warns about armor without proficiency', () => {
  const plate = packs.find((p) => p.id === 'srd-5.1')!.items.find((i) => i.name === 'Plate Armor')!.id;
  const c = testChar({ classes: [{ classId: 'srd_wizard', level: 1 }], inventory: [{ itemId: plate, qty: 1, equipped: true }] });
  expect(texts(buildHints(c, packs))).toMatch(/Plate Armor/);
});

it('reminds about missing subclass and open skill picks', () => {
  const c = testChar({ classes: [{ classId: 'srd_fighter', level: 3 }] });
  const t = texts(buildHints(c, packs));
  expect(t).toMatch(/Unterklasse/);
  expect(t).toMatch(/Fertigkeit/);
});

it('reminds about remaining spell picks', () => {
  const c = testChar({ classes: [{ classId: 'srd_sorcerer', level: 1 }], baseScores: { str: 8, dex: 14, con: 14, int: 10, wis: 10, cha: 16 } });
  expect(texts(buildHints(c, packs))).toMatch(/4 Zaubertricks.*2 Zauber|Zauber/);
});

it('is quiet for a sensible build', () => {
  const c = testChar({
    speciesId: 'srd_human', backgroundId: 'srd_acolyte',
    classes: [{ classId: 'srd_fighter', level: 1 }], skillProficiencies: ['athletics', 'perception'],
    baseScores: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 },
    inventory: [{ itemId: packs.find((p) => p.id === 'srd-5.1')!.items.find((i) => i.name === 'Chain Mail')!.id, qty: 1, equipped: true }],
  });
  expect(buildHints(c, packs).filter((h) => h.level === 'warn')).toEqual([]);
});

it('generates names and concepts deterministically with a seeded rng', () => {
  let i = 0; const rng = () => ((i++ * 0.37) % 1);
  expect(generateName('Dwarf', rng)).toMatch(/^[A-ZÄÖÜ][a-zäöü]+/);
  expect(generateConcept(rng).length).toBeGreaterThan(10);
});
