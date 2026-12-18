import { parseAbilityBonuses, parseSkills, parseAbilities } from './build-packs';
import { metaFor } from './class-meta';

it('parses ability score increases from trait text', () => {
  expect(parseAbilityBonuses('Your Strength score increases by 2, and your Charisma score increases by 1.')).toEqual({ str: 2, cha: 1 });
  expect(parseAbilityBonuses('Your ability scores each increase by 1.')).toMatchObject({ str: 1, cha: 1 });
});
it('parses skills and abilities lists', () => {
  expect(parseSkills('Insight and Religion')).toEqual(['insight', 'religion']);
  expect(parseSkills('Sleight of Hand, Stealth')).toEqual(['sleight-of-hand', 'stealth']);
  expect(parseAbilities('Intelligence, Wisdom, Charisma')).toEqual(['int', 'wis', 'cha']);
});
it('applies 2024 overrides', () => {
  expect(metaFor('Cleric', '2014')!.subclassLevel).toBe(1);
  expect(metaFor('Cleric', '2024')!.subclassLevel).toBe(3);
  expect(metaFor('Wizard', '2024')!.spellcasting!.spellsKnown![0]).toBe(4);
  expect(metaFor('Theurge', '2014')).toBeUndefined();
});
