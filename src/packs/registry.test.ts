import { loadBundledPacks, importPack, editionConflicts } from './registry';
import { getOptions, findEntity } from './query';
import type { Pack } from '../model/types';

const mk = (over: Partial<Pack>): Pack => ({
  id: 'x', name: 'X', edition: '2014', category: 'homebrew', license: '', attribution: '',
  species: [], classes: [], subclasses: [], backgrounds: [], feats: [], spells: [], items: [], ...over,
});

describe('bundled packs', () => {
  it('include SRD 5.1 and SRD 5.2 with content', () => {
    const packs = loadBundledPacks();
    const ids = packs.map((p) => p.id);
    expect(ids).toContain('srd-5.1');
    expect(ids).toContain('srd-5.2');
    const srd = packs.find((p) => p.id === 'srd-5.1')!;
    expect(srd.classes.map((c) => c.name)).toContain('Wizard');
    expect(srd.items.find((i) => i.name === 'Shield')?.type).toBe('shield');
  });
});

describe('importPack', () => {
  it('rejects invalid JSON with a message', () => {
    const r = importPack('{bad');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/JSON/i);
  });
  it('rejects a pack whose id collides with a bundled pack', () => {
    const r = importPack(JSON.stringify(mk({ id: 'srd-5.1' })), ['srd-5.1']);
    expect(r.ok).toBe(false);
  });
  it('rejects schema errors with a readable message', () => {
    const r = importPack(JSON.stringify({ id: 'a', name: 'A' }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/edition/);
  });
  it('accepts a valid pack and forces category homebrew if missing packIds', () => {
    const r = importPack(JSON.stringify({ ...mk({ id: 'hb' }), spells: [{ id: 's', name: 'Zap', packId: 'other', level: 1 }] }));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.pack.spells[0].packId).toBe('hb');
  });
});

describe('editionConflicts', () => {
  it('warns when 2014 and 2024 packs are both enabled', () => {
    expect(editionConflicts([mk({ id: 'a' }), mk({ id: 'b', edition: '2024' })])).toHaveLength(1);
  });
  it('warns when legacy packs are enabled', () => {
    expect(editionConflicts([mk({ id: 'a', category: 'legacy' })])).toHaveLength(1);
  });
  it('is empty for a single edition', () => {
    expect(editionConflicts([mk({ id: 'a' }), mk({ id: 'b' })])).toEqual([]);
  });
});

describe('getOptions', () => {
  const p1 = mk({ id: 'p1', spells: [{ id: 's1', name: 'A', packId: 'p1', description: '', level: 0, school: '', castingTime: '', range: '', components: '', duration: '', concentration: false, ritual: false, classes: [] }] });
  const p2 = mk({ id: 'p2', spells: [{ ...p1.spells[0], id: 's2', packId: 'p2' }] });
  it('returns only entities of the given packs', () => {
    expect(getOptions('spells', [p1]).map((s) => s.id)).toEqual(['s1']);
  });
  it('findEntity searches all packs', () => {
    expect(findEntity('spells', 's2', [p1, p2])?.packId).toBe('p2');
  });
});
