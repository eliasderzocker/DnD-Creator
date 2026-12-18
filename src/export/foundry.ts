/**
 * Converts a character into a Foundry VTT actor for the dnd5e system (v4+ data model, tested against 6.x schema).
 * The result works with "Import Data" on an actor and with the DnD-Creator Importer module.
 */
import type { Ability, Background, Character, ClassDef, Feat, Item, Pack, Skill, Species, Spell, Subclass } from '../model/types';
import { ABILITIES, SKILLS } from '../model/schema';
import { findEntity } from '../packs/query';
import { deriveStats } from '../rules/derive';
import { STORY_LABELS } from '../ai/prompts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = Record<string, any>;

export const FOUNDRY_SKILL: Record<Skill, string> = {
  acrobatics: 'acr', 'animal-handling': 'ani', arcana: 'arc', athletics: 'ath', deception: 'dec', history: 'his',
  insight: 'ins', intimidation: 'itm', investigation: 'inv', medicine: 'med', nature: 'nat', perception: 'prc',
  performance: 'prf', persuasion: 'per', religion: 'rel', 'sleight-of-hand': 'slt', stealth: 'ste', survival: 'sur',
};
const SCHOOL: Record<string, string> = {
  abjuration: 'abj', conjuration: 'con', divination: 'div', enchantment: 'enc', evocation: 'evo', illusion: 'ill', necromancy: 'nec', transmutation: 'trs',
};

const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const html = (text: string) =>
  text.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>')}</p>`).join('');

function sourceOf(packId: string, packs: Pack[]) {
  const p = packs.find((x) => x.id === packId);
  return { custom: p?.name ?? packId, book: p?.name ?? packId, license: p?.license ?? '', rules: p?.edition === '2024' ? '2024' : '2014' };
}

function baseItem(e: { id: string; name: string; packId: string; description: string }, type: string, packs: Pack[], system: Json = {}): Json {
  return {
    name: e.name,
    type,
    img: undefined,
    system: { description: { value: html(e.description) }, identifier: slug(e.name), source: sourceOf(e.packId, packs), ...system },
    flags: { 'dnd-creator': { id: e.id, packId: e.packId } },
  };
}

function components(s: Spell): string[] {
  const out: string[] = [];
  if (/\bV\b/.test(s.components)) out.push('vocal');
  if (/\bS\b/.test(s.components)) out.push('somatic');
  if (/\bM\b/.test(s.components)) out.push('material');
  if (s.concentration) out.push('concentration');
  if (s.ritual) out.push('ritual');
  return out;
}

function spellItem(s: Spell, packs: Pack[], prepared: boolean, pact: boolean): Json {
  const material = /M \(([^)]*)\)/.exec(s.components)?.[1] ?? '';
  return baseItem(s, 'spell', packs, {
    level: s.level,
    school: SCHOOL[s.school.toLowerCase()] ?? '',
    properties: components(s),
    materials: { value: material, consumed: false, cost: 0, supply: 0 },
    method: pact && s.level > 0 ? 'pact' : 'spell',
    prepared: s.level === 0 || prepared ? 1 : 0,
    // dnd5e 4.x shape (ignored by 5.x, which uses method/prepared)
    preparation: { mode: pact && s.level > 0 ? 'pact' : 'prepared', prepared: s.level === 0 || prepared },
    description: { value: html(s.description) + (s.higherLevels ? `<p><strong>At Higher Levels.</strong> ${esc(s.higherLevels)}</p>` : '') + `<p><em>${esc([s.castingTime, s.range, s.components, s.duration].filter(Boolean).join(' · '))}</em></p>` },
  });
}

function dice(expr: string) {
  const m = /(\d+)d(\d+)/.exec(expr);
  return m ? { number: Number(m[1]), denomination: Number(m[2]) } : { number: null, denomination: null, custom: { enabled: true, formula: expr } };
}

function physicalItem(it: Item, qty: number, equipped: boolean, packs: Pack[]): Json {
  const common = { quantity: qty, equipped, weight: { value: it.weight ?? 0, units: 'lb' }, price: { value: Number(/[\d.]+/.exec(it.cost ?? '')?.[0] ?? 0), denomination: /sp/.test(it.cost ?? '') ? 'sp' : /cp/.test(it.cost ?? '') ? 'cp' : 'gp' } };
  if (it.type === 'weapon' && it.weapon) {
    const props = it.weapon.properties.map((p) => p.toLowerCase());
    const map: Record<string, string> = { finesse: 'fin', heavy: 'hvy', light: 'lgt', loading: 'lod', reach: 'rch', thrown: 'thr', 'two-handed': 'two', versatile: 'ver', ammunition: 'amm', special: 'spc' };
    const versatile = /versatile \((\d+d\d+)\)/.exec(props.join(' '))?.[1];
    return baseItem(it, 'weapon', packs, {
      ...common,
      type: { value: `${it.weapon.category}${it.weapon.ranged ? 'R' : 'M'}`, baseItem: slug(it.name).replace(/-/g, '') },
      damage: { base: { ...dice(it.weapon.damage), types: [it.weapon.damageType.toLowerCase()].filter(Boolean) }, ...(versatile ? { versatile: { ...dice(versatile), types: [it.weapon.damageType.toLowerCase()] } } : {}) },
      properties: Object.entries(map).filter(([k]) => props.some((p) => p.startsWith(k))).map(([, v]) => v),
      proficient: null,
    });
  }
  if ((it.type === 'armor' && it.armor) || it.type === 'shield') {
    return baseItem(it, 'equipment', packs, {
      ...common,
      type: { value: it.type === 'shield' ? 'shield' : it.armor!.category, baseItem: slug(it.name).replace(/-(armor|mail)$/, '').replace(/-/g, '') },
      armor: { value: it.type === 'shield' ? 2 : it.armor!.base, dex: it.type === 'shield' ? null : it.armor!.dexCap },
      proficient: null,
    });
  }
  if (it.type === 'tool') return baseItem(it, 'tool', packs, { ...common, type: { value: '' } });
  if (it.type === 'consumable') return baseItem(it, 'consumable', packs, { ...common, type: { value: 'potion' } });
  return baseItem(it, 'loot', packs, { ...common, type: { value: 'gear' } });
}

export function toFoundryActor(c: Character, packs: Pack[]): Json {
  const d = deriveStats(c, packs);
  const items: Json[] = [];

  const sp = findEntity('species', c.speciesId, packs) as Species | undefined;
  if (sp) {
    items.push(baseItem(sp, 'race', packs, {
      movement: { walk: sp.speed, units: 'ft' },
      senses: { darkvision: sp.darkvision ?? 0, units: 'ft' },
      type: { value: 'humanoid' },
      description: { value: html(sp.description) + sp.traits.map((t) => `<p><strong>${esc(t.name)}.</strong> ${esc(t.description)}</p>`).join('') },
    }));
  }
  const bg = findEntity('backgrounds', c.backgroundId, packs) as Background | undefined;
  if (bg) items.push(baseItem(bg, 'background', packs));

  c.classes.forEach((cl, idx) => {
    const def = findEntity('classes', cl.classId, packs) as ClassDef | undefined;
    if (!def) return;
    const identifier = slug(def.name);
    items.push(baseItem(def, 'class', packs, {
      identifier,
      levels: cl.level,
      hd: { denomination: `d${def.hitDie}`, spent: 0, additional: '' },
      primaryAbility: { value: def.primaryAbility, all: false },
      spellcasting: def.spellcasting ? { progression: def.spellcasting.progression, ability: def.spellcasting.ability } : { progression: 'none', ability: '' },
      ...(idx === 0 ? { saves: def.savingThrows } : {}),
    }));
    const sub = findEntity('subclasses', cl.subclassId, packs) as Subclass | undefined;
    if (sub) items.push(baseItem(sub, 'subclass', packs, { classIdentifier: identifier }));
    for (const f of [...def.features, ...(sub?.features ?? [])].filter((f) => f.level <= cl.level)) {
      items.push({
        name: f.name, type: 'feat',
        system: { description: { value: html(f.description) }, type: { value: 'class', subtype: '' }, requirements: `${sub?.features.includes(f) ? sub.name : def.name} ${f.level}`, source: sourceOf(def.packId, packs) },
        flags: { 'dnd-creator': { feature: true } },
      });
    }
  });

  for (const id of c.featIds) {
    const f = findEntity('feats', id, packs) as Feat | undefined;
    if (f) items.push(baseItem(f, 'feat', packs, { type: { value: 'feat', subtype: f.category ?? '' }, requirements: f.prerequisite ?? '' }));
  }
  const casterDefs = c.classes.map((cl) => findEntity('classes', cl.classId, packs) as ClassDef | undefined).filter((d): d is ClassDef => !!d?.spellcasting);
  const onlyPact = casterDefs.length > 0 && casterDefs.every((d) => d.spellcasting!.progression === 'pact');
  for (const id of c.spellIds) {
    const s = findEntity('spells', id, packs) as Spell | undefined;
    if (!s) continue;
    // Pact if only a pact caster can cast it (or the character is a pure pact caster).
    const castBy = casterDefs.filter((d) => s.classes.includes(d.name.toLowerCase()));
    const pact = onlyPact || (castBy.length > 0 && castBy.every((d) => d.spellcasting!.progression === 'pact'));
    items.push(spellItem(s, packs, true, pact));
  }
  for (const inv of c.inventory) {
    const it = findEntity('items', inv.itemId, packs) as Item | undefined;
    if (it) items.push(physicalItem(it, inv.qty, inv.equipped, packs));
  }

  const abilities: Json = {};
  for (const a of ABILITIES) abilities[a] = { value: d.scores[a], proficient: d.saveProficiencies.includes(a as Ability) ? 1 : 0 };
  const skills: Json = {};
  for (const s of SKILLS) skills[FOUNDRY_SKILL[s]] = { value: d.skillProficiencies.includes(s) ? 1 : 0, ability: undefined };
  for (const k of Object.keys(skills)) delete skills[k].ability;

  const story = c.story;
  const bioParts = (['origin', 'family', 'turningPoint', 'secret', 'goals', 'fears', 'freeText'] as const)
    .filter((k) => story[k]?.trim())
    .map((k) => `<h3>${STORY_LABELS[k]}</h3>${html(story[k])}`);
  if (c.notes.trim()) bioParts.push(`<h3>Notizen</h3>${html(c.notes)}`);

  return {
    name: c.name,
    type: 'character',
    img: 'icons/svg/mystery-man.svg',
    system: {
      abilities,
      skills,
      attributes: {
        hp: { value: d.maxHp, max: d.maxHp, temp: 0 },
        movement: { walk: d.speed, units: 'ft' },
        senses: { darkvision: sp?.darkvision ?? 0, units: 'ft' },
        spellcasting: d.spellcastingAbility ?? '',
      },
      details: {
        alignment: c.alignment,
        ideal: story.ideals,
        bond: story.bonds,
        flaw: story.flaws,
        trait: story.voiceNotes,
        appearance: story.appearance,
        biography: { value: bioParts.join(''), public: '' },
        originalClass: '',
      },
    },
    prototypeToken: { name: c.name, actorLink: true, disposition: 1, sight: { enabled: true } },
    items,
    flags: { 'dnd-creator': { characterId: c.id, edition: c.edition, exportedAt: new Date().toISOString(), version: 1 } },
  };
}
