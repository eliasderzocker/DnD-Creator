import { mod, pointBuyCost, validatePointBuy, STANDARD_ARRAY, roll4d6DropLowest, proficiencyBonus } from './abilities';

it('computes modifiers', () => {
  expect(mod(10)).toBe(0);
  expect(mod(15)).toBe(2);
  expect(mod(8)).toBe(-1);
  expect(mod(1)).toBe(-5);
  expect(mod(20)).toBe(5);
});
it('computes point buy cost', () => {
  expect(pointBuyCost({ str: 15, dex: 15, con: 15, int: 8, wis: 8, cha: 8 })).toBe(27);
  expect(pointBuyCost({ str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 })).toBe(0);
});
it('validates point buy', () => {
  expect(validatePointBuy({ str: 15, dex: 15, con: 15, int: 8, wis: 8, cha: 8 })).toBeNull();
  expect(validatePointBuy({ str: 16, dex: 8, con: 8, int: 8, wis: 8, cha: 8 })).toMatch(/8.*15/);
  expect(validatePointBuy({ str: 15, dex: 15, con: 15, int: 10, wis: 8, cha: 8 })).toMatch(/27/);
});
it('has the standard array', () => expect(STANDARD_ARRAY).toEqual([15, 14, 13, 12, 10, 8]));
it('rolls 4d6 drop lowest', () => {
  const seq = [0.99, 0.0, 0.5, 0.99]; let i = 0;
  expect(roll4d6DropLowest(() => seq[i++])).toBe(6 + 4 + 6);
});
it('computes proficiency bonus', () => {
  expect(proficiencyBonus(1)).toBe(2);
  expect(proficiencyBonus(5)).toBe(3);
  expect(proficiencyBonus(17)).toBe(6);
});
