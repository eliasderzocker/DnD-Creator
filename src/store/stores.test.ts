import { useSettings, allPacks, enabledPacks } from './settings';
import { useCharacters } from './characters';
import { exportCharacterText, parseCharacterFile } from '../export/file';
import type { Pack } from '../model/types';

const hb: Pack = { id: 'hb', name: 'HB', edition: '2014', category: 'homebrew', license: '', attribution: '', species: [], classes: [], subclasses: [], backgrounds: [], feats: [], spells: [], items: [] };

beforeEach(() => {
  localStorage.clear();
  useSettings.setState(useSettings.getInitialState());
  useCharacters.setState(useCharacters.getInitialState());
});

describe('settings', () => {
  it('enables both SRDs by default', () => {
    expect(useSettings.getState().enabledPackIds).toEqual(expect.arrayContaining(['srd-5.1', 'srd-5.2']));
  });
  it('toggles packs and persists to localStorage', () => {
    useSettings.getState().togglePack('kp-deep-magic');
    expect(useSettings.getState().enabledPackIds).toContain('kp-deep-magic');
    expect(localStorage.getItem('dndc-settings')).toContain('kp-deep-magic');
    useSettings.getState().togglePack('kp-deep-magic');
    expect(useSettings.getState().enabledPackIds).not.toContain('kp-deep-magic');
  });
  it('adds imported packs, enables them, and lists them in allPacks', () => {
    useSettings.getState().addPack(hb);
    const s = useSettings.getState();
    expect(allPacks(s).map((p) => p.id)).toContain('hb');
    expect(enabledPacks(s).map((p) => p.id)).toContain('hb');
    s.removePack('hb');
    expect(allPacks(useSettings.getState()).map((p) => p.id)).not.toContain('hb');
  });
});

describe('characters', () => {
  it('creates, updates and removes characters', () => {
    const id = useCharacters.getState().create('2024');
    useCharacters.getState().update(id, { name: 'Aria' });
    expect(useCharacters.getState().characters[0].name).toBe('Aria');
    expect(useCharacters.getState().characters[0].edition).toBe('2024');
    useCharacters.getState().remove(id);
    expect(useCharacters.getState().characters).toEqual([]);
  });
  it('keeps a character intact when its pack is disabled', () => {
    const id = useCharacters.getState().create('2014');
    useCharacters.getState().update(id, { speciesId: 'srd_elf' });
    useSettings.getState().togglePack('srd-5.1');
    expect(useCharacters.getState().characters[0].speciesId).toBe('srd_elf');
  });
});

describe('character file', () => {
  it('round-trips', () => {
    const id = useCharacters.getState().create('2014');
    useCharacters.getState().update(id, { name: 'Bo', spellIds: ['srd_fireball'] });
    const c = useCharacters.getState().characters[0];
    expect(parseCharacterFile(exportCharacterText(c))).toEqual(c);
  });
  it('rejects garbage', () => {
    expect(() => parseCharacterFile('{"x":1}')).toThrow();
    expect(() => parseCharacterFile('nope')).toThrow();
  });
});

describe('storage failures', () => {
  it('rolls back and reports when a pack does not fit into browser storage', () => {
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k: string, v: string) { if (k === 'dndc-settings' && v.includes('"hb"')) throw new DOMException('full', 'QuotaExceededError'); return orig.call(this, k, v); };
    try {
      const err = useSettings.getState().addPack(hb);
      expect(err).toMatch(/zu gross|Speicher/);
      expect(allPacks(useSettings.getState()).map((p) => p.id)).not.toContain('hb');
      useSettings.getState().togglePack('kp-deep-magic');
      expect(useSettings.getState().enabledPackIds).toContain('kp-deep-magic');
    } finally {
      Storage.prototype.setItem = orig;
    }
  });
});
