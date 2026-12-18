/** Pure helpers for the DnD-Creator importer (no Foundry globals – unit tested). */

/** Fields that belong to the character, not to the rules text, per item type. */
const KEEP = {
  spell: ['prepared', 'method'],
  class: ['levels'],
  weapon: ['quantity', 'equipped'],
  equipment: ['quantity', 'equipped'],
  consumable: ['quantity', 'equipped'],
  tool: ['quantity', 'equipped'],
  loot: ['quantity', 'equipped'],
  container: ['quantity', 'equipped'],
};

export const matchKey = (name, type) => `${type}::${String(name).toLowerCase().replace(/\s+/g, ' ').trim()}`;

/** Merge an exported item with its compendium counterpart: compendium rules data wins, character state is kept. */
export function mergeWithCompendium(exported, compendiumData, uuid) {
  const data = structuredClone(compendiumData);
  delete data._id;
  delete data.folder;
  delete data.sort;
  delete data.ownership;
  for (const key of KEEP[exported.type] ?? []) {
    if (exported.system?.[key] !== undefined) data.system[key] = exported.system[key];
  }
  data.flags = { ...(data.flags ?? {}), ...(exported.flags ?? {}) };
  data._stats = { ...(data._stats ?? {}), compendiumSource: uuid };
  return data;
}

/** Finds a previously imported actor by reading raw flags (getFlag would throw: "dnd-creator" is not a module scope). */
export function findExistingActor(actors, characterId) {
  if (!characterId) return undefined;
  return [...actors].find((a) => a.flags?.['dnd-creator']?.characterId === characterId);
}

/** Picks the best compendium entry: same name+type, preferring the character's rules edition. */
export function pickMatch(entries, name, type, rules) {
  const key = matchKey(name, type);
  const hits = entries.filter((e) => e.key === key);
  return hits.find((e) => rules && e.rules === rules) ?? hits.find((e) => !e.rules) ?? hits[0];
}

export function validateExport(json) {
  if (!json || typeof json !== 'object') return 'Die Datei enthält kein gültiges JSON-Objekt.';
  if (json.type !== 'character') return 'Erwartet wird ein Actor vom Typ "character" (Export aus DnD-Creator → "Foundry VTT").';
  if (!json.name || !Array.isArray(json.items) || typeof json.system !== 'object') return 'Unvollständiger Export: name, system oder items fehlen.';
  return null;
}
