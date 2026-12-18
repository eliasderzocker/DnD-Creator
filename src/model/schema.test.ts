import { parsePack } from './schema';

const minimal = {
  id: 'test',
  name: 'Test Pack',
  edition: '2014',
  category: 'homebrew',
  license: 'CC-BY-4.0',
  attribution: 'Me',
};

describe('parsePack', () => {
  it('parses a minimal valid pack and defaults entity lists to empty', () => {
    const p = parsePack(minimal);
    expect(p.id).toBe('test');
    expect(p.spells).toEqual([]);
    expect(p.classes).toEqual([]);
  });

  it('throws when edition is missing', () => {
    const { edition: _e, ...rest } = minimal;
    expect(() => parsePack(rest)).toThrow();
  });

  it('throws on unknown category', () => {
    expect(() => parsePack({ ...minimal, category: 'stolen' })).toThrow();
  });

  it('parses a class with spellcasting', () => {
    const p = parsePack({
      ...minimal,
      classes: [
        {
          id: 'wiz', name: 'Wizard', packId: 'test', description: '', hitDie: 6,
          savingThrows: ['int', 'wis'], skillChoices: { count: 2, from: ['arcana', 'history'] },
          spellcasting: { ability: 'int', progression: 'full', preparation: 'prepared' },
          features: [{ level: 1, name: 'Arcane Recovery', description: '' }], subclassLevel: 2,
        },
      ],
    });
    expect(p.classes[0].spellcasting?.progression).toBe('full');
  });
});
