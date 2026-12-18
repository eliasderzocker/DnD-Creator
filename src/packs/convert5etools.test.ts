import { convert5etools, looksLike5etools, stripTags } from './convert5etools';
import { parsePack } from '../model/schema';

const brew = {
  _meta: { sources: [{ json: 'MyBrew', full: 'My Great Brew', authors: ['Ann'], url: 'https://example.com' }] },
  spell: [{
    name: 'Frost Lance', source: 'MyBrew', level: 2, school: 'V',
    time: [{ number: 1, unit: 'action' }], range: { type: 'point', distance: { type: 'feet', amount: 60 } },
    components: { v: true, s: true, m: 'a shard of ice' },
    duration: [{ type: 'timed', duration: { type: 'minute', amount: 1 }, concentration: true }],
    meta: { ritual: true },
    entries: ['You hurl a lance dealing {@damage 3d8} cold damage.', { type: 'list', items: ['one', 'two'] }],
    entriesHigherLevel: [{ type: 'entries', name: 'At Higher Levels', entries: ['+1d8 per slot.'] }],
    classes: { fromClassList: [{ name: 'Wizard', source: 'PHB' }] },
  }],
  race: [{ name: 'Frostling', source: 'MyBrew', size: ['S'], speed: { walk: 25 }, ability: [{ con: 2, wis: 1 }], darkvision: 60, entries: [{ type: 'entries', name: 'Cold Blood', entries: ['Resist cold.'] }] }],
  feat: [{ name: 'Icy Heart', source: 'MyBrew', prerequisite: [{ ability: [{ con: 13 }] }], entries: ['You are cool.'] }],
  background: [{ name: 'Glacier Guide', source: 'MyBrew', skillProficiencies: [{ survival: true, 'animal handling': true }], entries: ['Guide.'] }],
  item: [
    { name: 'Ice Axe', source: 'MyBrew', type: 'M', weaponCategory: 'martial', dmg1: '1d8', dmgType: 'S', property: ['V'], value: 1500, weight: 4, entries: ['Cold.'] },
    { name: 'Frost Plate', source: 'MyBrew', type: 'HA', ac: 18, entries: [] },
  ],
  subclass: [{ name: 'Path of Frost', shortName: 'Frost', source: 'MyBrew', className: 'Barbarian', classSource: 'PHB' }],
  subclassFeature: [{ name: 'Frozen Rage', source: 'MyBrew', className: 'Barbarian', subclassShortName: 'Frost', level: 3, entries: ['Brr.'] }],
};

it('detects 5etools homebrew', () => {
  expect(looksLike5etools(brew)).toBe(true);
  expect(looksLike5etools({ id: 'x', edition: '2014' })).toBe(false);
});

it('strips 5etools tags', () => {
  expect(stripTags('deal {@damage 3d8} and {@spell fireball|PHB|Fire Ball}')).toBe('deal 3d8 and Fire Ball');
});

describe('convert5etools', () => {
  const pack = parsePack(convert5etools(brew, 'homebrew'));
  it('creates pack metadata from _meta', () => {
    expect(pack.name).toBe('My Great Brew');
    expect(pack.id).toBe('5et-mybrew');
    expect(pack.attribution).toContain('Ann');
  });
  it('converts spells', () => {
    const s = pack.spells[0];
    expect(s).toMatchObject({ name: 'Frost Lance', level: 2, school: 'Evocation', castingTime: '1 action', range: '60 feet', concentration: true, ritual: true, classes: ['wizard'] });
    expect(s.components).toBe('V, S, M (a shard of ice)');
    expect(s.duration).toBe('Concentration, up to 1 minute');
    expect(s.description).toContain('3d8 cold');
    expect(s.description).toContain('• one');
    expect(s.higherLevels).toContain('+1d8');
  });
  it('converts races', () => {
    expect(pack.species[0]).toMatchObject({ name: 'Frostling', size: 'Small', speed: 25, darkvision: 60, abilityBonuses: { con: 2, wis: 1 } });
    expect(pack.species[0].traits[0].name).toBe('Cold Blood');
  });
  it('converts feats, backgrounds, items and subclasses', () => {
    expect(pack.feats[0].prerequisite).toBe('Con 13');
    expect(pack.backgrounds[0].skillProficiencies).toEqual(['survival', 'animal-handling']);
    expect(pack.items[0]).toMatchObject({ type: 'weapon', cost: '15 gp', weapon: { damage: '1d8', damageType: 'Slashing', category: 'martial' } });
    expect(pack.items[1]).toMatchObject({ type: 'armor', armor: { base: 18, dexCap: 0, category: 'heavy' } });
    expect(pack.subclasses[0]).toMatchObject({ name: 'Path of Frost', classId: 'srd_barbarian' });
    expect(pack.subclasses[0].features[0]).toMatchObject({ level: 3, name: 'Frozen Rage' });
  });
});
