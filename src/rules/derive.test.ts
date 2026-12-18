import { deriveStats } from './derive';
import { spellSlots, spellLimits } from './spells';
import { loadBundledPacks } from '../packs/registry';
import { testChar } from './testChar';

const packs = loadBundledPacks().filter((p) => p.id === 'srd-5.1' || p.id === 'srd-5.2');
const item = (name: string, pack = 'srd-5.1') => packs.find((p) => p.id === pack)!.items.find((i) => i.name === name)!.id;

describe('deriveStats', () => {
  it('L1 fighter with Con 14 has 12 HP', () => {
    const c = testChar({ classes: [{ classId: 'srd_fighter', level: 1 }], baseScores: { str: 15, dex: 12, con: 14, int: 8, wis: 10, cha: 10 } });
    const d = deriveStats(c, packs);
    expect(d.maxHp).toBe(12);
    expect(d.saves.str).toBe(4);
    expect(d.saves.dex).toBe(1);
  });
  it('averages HP after level 1', () => {
    const c = testChar({ classes: [{ classId: 'srd_wizard', level: 3 }], baseScores: { str: 8, dex: 14, con: 12, int: 16, wis: 10, cha: 10 } });
    expect(deriveStats(c, packs).maxHp).toBe(6 + 1 + 2 * (4 + 1));
  });
  it('L3 wizard with Int 16 has DC 13 and attack +5', () => {
    const c = testChar({ classes: [{ classId: 'srd_wizard', level: 3 }], baseScores: { str: 8, dex: 14, con: 12, int: 16, wis: 10, cha: 10 } });
    const d = deriveStats(c, packs);
    expect(d.spellSaveDc).toBe(13);
    expect(d.spellAttack).toBe(5);
    expect(d.spellSlots).toEqual([4, 2]);
  });
  it('applies species ability bonuses', () => {
    const c = testChar({ speciesId: 'srd_hill-dwarf', classes: [{ classId: 'srd_fighter', level: 1 }] });
    const d = deriveStats(c, packs);
    expect(d.scores.con).toBe(12);
    expect(d.scores.wis).toBe(11);
    expect(d.speed).toBe(25);
  });
  it('unarmored AC is 10 + Dex', () => {
    const c = testChar({ baseScores: { str: 10, dex: 16, con: 10, int: 10, wis: 10, cha: 10 } });
    expect(deriveStats(c, packs).ac).toBe(13);
  });
  it('medium armor caps Dex at 2 and shield adds 2', () => {
    const c = testChar({
      baseScores: { str: 10, dex: 18, con: 10, int: 10, wis: 10, cha: 10 },
      inventory: [{ itemId: item('Scale Mail'), qty: 1, equipped: true }, { itemId: item('Shield'), qty: 1, equipped: true }],
    });
    expect(deriveStats(c, packs).ac).toBe(14 + 2 + 2);
  });
  it('heavy armor ignores Dex', () => {
    const c = testChar({ baseScores: { str: 10, dex: 8, con: 10, int: 10, wis: 10, cha: 10 }, inventory: [{ itemId: item('Plate Armor'), qty: 1, equipped: true }] });
    expect(deriveStats(c, packs).ac).toBe(18);
  });
  it('barbarian unarmored defense adds Con', () => {
    const c = testChar({ classes: [{ classId: 'srd_barbarian', level: 1 }], baseScores: { str: 15, dex: 14, con: 16, int: 8, wis: 10, cha: 8 } });
    expect(deriveStats(c, packs).ac).toBe(10 + 2 + 3);
  });
  it('skills include class picks and background, passive perception', () => {
    const c = testChar({ backgroundId: 'srd_acolyte', skillProficiencies: ['perception'], classes: [{ classId: 'srd_cleric', level: 1 }], baseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 14, cha: 10 } });
    const d = deriveStats(c, packs);
    expect(d.skills.insight).toBe(4);
    expect(d.skills.perception).toBe(4);
    expect(d.skills.arcana).toBe(0);
    expect(d.passivePerception).toBe(14);
  });
  it('survives unknown ids (disabled pack) without crashing', () => {
    const c = testChar({ speciesId: 'gone', classes: [{ classId: 'gone', level: 2 }], inventory: [{ itemId: 'gone', qty: 1, equipped: true }] });
    const d = deriveStats(c, packs);
    expect(d.maxHp).toBeGreaterThan(0);
    expect(d.missing.length).toBeGreaterThan(0);
  });
});

describe('spell slots', () => {
  it('multiclass Paladin 2 / Sorcerer 3 → caster level 4', () => {
    const c = testChar({ classes: [{ classId: 'srd_paladin', level: 2 }, { classId: 'srd_sorcerer', level: 3 }] });
    expect(spellSlots(c, packs).slots).toEqual([4, 3]);
  });
  it('2014 single-class paladin 1 has no slots, 3 has [3]', () => {
    expect(spellSlots(testChar({ classes: [{ classId: 'srd_paladin', level: 1 }] }), packs).slots).toEqual([]);
    expect(spellSlots(testChar({ classes: [{ classId: 'srd_paladin', level: 3 }] }), packs).slots).toEqual([3]);
  });
  it('2024 paladin 1 has 2 slots', () => {
    expect(spellSlots(testChar({ edition: '2024', classes: [{ classId: 'srd-2024_paladin', level: 1 }] }), packs).slots).toEqual([2]);
  });
  it('warlock gets pact slots', () => {
    const s = spellSlots(testChar({ classes: [{ classId: 'srd_warlock', level: 5 }] }), packs);
    expect(s.slots).toEqual([]);
    expect(s.pact).toEqual({ level: 3, count: 2 });
  });
});

describe('spell limits', () => {
  it('2014 wizard prepares Int mod + level, cantrips 3', () => {
    const c = testChar({ classes: [{ classId: 'srd_wizard', level: 1 }], baseScores: { str: 10, dex: 10, con: 10, int: 16, wis: 10, cha: 10 } });
    expect(spellLimits(c, packs)).toEqual({ cantrips: 3, spells: 4 });
  });
  it('2014 sorcerer uses known table', () => {
    expect(spellLimits(testChar({ classes: [{ classId: 'srd_sorcerer', level: 1 }] }), packs)).toEqual({ cantrips: 4, spells: 2 });
  });
  it('2024 wizard uses prepared table', () => {
    expect(spellLimits(testChar({ edition: '2024', classes: [{ classId: 'srd-2024_wizard', level: 1 }] }), packs)).toEqual({ cantrips: 3, spells: 4 });
  });
  it('non-casters have zero', () => {
    expect(spellLimits(testChar({ classes: [{ classId: 'srd_fighter', level: 5 }] }), packs)).toEqual({ cantrips: 0, spells: 0 });
  });
});

describe('imported classes with short tables', () => {
  it('treats missing spellsKnown entries as 0 instead of NaN', () => {
    const p = { ...packs[0], id: 'hb', classes: [{ ...packs[0].classes.find((c) => c.name === 'Sorcerer')!, id: 'hb_sorc', spellcasting: { ability: 'cha' as const, progression: 'full' as const, preparation: 'known' as const, cantripsKnown: [4], spellsKnown: [2] } }] };
    const lim = spellLimits(testChar({ classes: [{ classId: 'hb_sorc', level: 3 }] }), [p]);
    expect(lim).toEqual({ cantrips: 0, spells: 0 });
  });
});
