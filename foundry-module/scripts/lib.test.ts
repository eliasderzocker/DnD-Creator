import { mergeWithCompendium, validateExport, matchKey } from './lib.mjs';

const exported = { name: 'Magic Missile', type: 'spell', system: { level: 1, prepared: 1, method: 'spell', description: { value: 'mine' } }, flags: { 'dnd-creator': { id: 'x' } } };
const comp = { _id: 'abc', name: 'Magic Missile', type: 'spell', img: 'icons/mm.webp', system: { level: 1, prepared: 0, method: 'spell', description: { value: 'official' }, activities: { a: {} } }, flags: { core: {} } };

it('keeps compendium data but preserves character-specific fields', () => {
  const m = mergeWithCompendium(exported, comp, 'Compendium.dnd5e.spells.Item.abc');
  expect(m.system.description.value).toBe('official');
  expect(m.system.activities).toBeDefined();
  expect(m.system.prepared).toBe(1);
  expect(m.img).toBe('icons/mm.webp');
  expect(m._id).toBeUndefined();
  expect(m._stats.compendiumSource).toBe('Compendium.dnd5e.spells.Item.abc');
  expect(m.flags['dnd-creator'].id).toBe('x');
});

it('preserves class levels and item quantity/equipped', () => {
  const m = mergeWithCompendium({ name: 'Wizard', type: 'class', system: { levels: 5 } }, { name: 'Wizard', type: 'class', system: { levels: 1, hd: { denomination: 'd6' } } }, 'u');
  expect(m.system.levels).toBe(5);
  expect(m.system.hd.denomination).toBe('d6');
  const w = mergeWithCompendium({ name: 'Dagger', type: 'weapon', system: { quantity: 3, equipped: true } }, { name: 'Dagger', type: 'weapon', system: { quantity: 1, equipped: false } }, 'u');
  expect(w.system).toMatchObject({ quantity: 3, equipped: true });
});

it('builds match keys case-insensitively', () => {
  expect(matchKey('Magic  Missile', 'spell')).toBe(matchKey('magic missile', 'spell'));
});

it('validates exports', () => {
  expect(validateExport({ type: 'character', name: 'A', system: {}, items: [] })).toBeNull();
  expect(validateExport({ type: 'npc' })).toMatch(/character/);
  expect(validateExport(null)).toBeTruthy();
});
