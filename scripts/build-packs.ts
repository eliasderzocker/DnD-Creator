/**
 * Builds source packs from the Open5e v2 API (open-licensed content only).
 * Usage: npm run build-packs
 * Output: data/packs/<doc>.json
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parsePack, SKILLS, ABILITIES } from '../src/model/schema';
import { CLASS_META, metaFor } from './class-meta';

const API = 'https://api.open5e.com/v2';
const OUT = join(import.meta.dirname, '..', 'data', 'packs');
const CACHE = process.env.OPEN5E_CACHE ?? join(import.meta.dirname, '..', '.cache', 'open5e');

type Category = 'core' | 'expanded' | 'legacy' | 'thirdparty' | 'homebrew';
interface DocDef { key: string; id: string; name: string; edition: '2014' | '2024'; category: Category; }

const DOCS: DocDef[] = [
  { key: 'srd-2014', id: 'srd-5.1', name: 'SRD 5.1 (5e Core Rules)', edition: '2014', category: 'core' },
  { key: 'srd-2024', id: 'srd-5.2', name: 'SRD 5.2 (5.5e Core Rules)', edition: '2024', category: 'core' },
  { key: 'toh', id: 'kp-tome-of-heroes', name: 'Tome of Heroes (Kobold Press)', edition: '2014', category: 'thirdparty' },
  { key: 'deepm', id: 'kp-deep-magic', name: 'Deep Magic (Kobold Press)', edition: '2014', category: 'thirdparty' },
  { key: 'deepmx', id: 'kp-deep-magic-extended', name: 'Deep Magic Extended (Kobold Press)', edition: '2014', category: 'thirdparty' },
  { key: 'kp', id: 'kp-compilation', name: 'Kobold Press Compilation', edition: '2014', category: 'thirdparty' },
  { key: 'wz', id: 'kp-warlock-zine', name: 'Warlock Zine (Kobold Press)', edition: '2014', category: 'thirdparty' },
  { key: 'bfrd', id: 'kp-black-flag', name: 'Black Flag SRD (Kobold Press)', edition: '2014', category: 'thirdparty' },
  { key: 'a5e-ag', id: 'a5e-adventurers-guide', name: "Level Up A5e – Adventurer's Guide", edition: '2014', category: 'thirdparty' },
  { key: 'a5e-ddg', id: 'a5e-dungeon-delvers-guide', name: "Level Up A5e – Dungeon Delver's Guide", edition: '2014', category: 'thirdparty' },
  { key: 'a5e-gpg', id: 'a5e-gate-pass-gazette', name: 'Level Up A5e – Gate Pass Gazette', edition: '2014', category: 'thirdparty' },
  { key: 'tdcs', id: 'grp-taldorei', name: "Tal'Dorei Campaign Setting (Green Ronin)", edition: '2014', category: 'thirdparty' },
  { key: 'open5e', id: 'open5e-originals', name: 'Open5e Originals', edition: '2014', category: 'homebrew' },
  { key: 'spells-that-dont-suck', id: 'spells-that-dont-suck', name: "Spells That Don't Suck", edition: '2014', category: 'homebrew' },
];

// deno-lint-ignore no-explicit-any
type Json = any;

async function fetchAll(endpoint: string, doc: string): Promise<Json[]> {
  mkdirSync(CACHE, { recursive: true });
  const cacheFile = join(CACHE, `${endpoint}-${doc}.json`);
  if (existsSync(cacheFile)) return JSON.parse(readFileSync(cacheFile, 'utf8'));
  const out: Json[] = [];
  let url: string | null = `${API}/${endpoint}/?document__key=${doc}&limit=100`;
  while (url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    const data: Json = await res.json();
    out.push(...data.results);
    url = data.next;
  }
  writeFileSync(cacheFile, JSON.stringify(out));
  return out;
}

const SKILL_BY_NAME = new Map(SKILLS.map((s) => [s.replace(/-/g, ' '), s]));
export function parseSkills(text: string) {
  const lower = text.toLowerCase();
  return SKILLS.filter((s) => lower.includes(s.replace(/-/g, ' ')));
}
const ABILITY_BY_NAME: Record<string, (typeof ABILITIES)[number]> = {
  strength: 'str', dexterity: 'dex', constitution: 'con', intelligence: 'int', wisdom: 'wis', charisma: 'cha',
};
export function parseAbilities(text: string) {
  const lower = text.toLowerCase();
  return Object.entries(ABILITY_BY_NAME).filter(([n]) => lower.includes(n)).map(([, a]) => a);
}
export function parseAbilityBonuses(text: string) {
  const out: Record<string, number> = {};
  const lower = text.toLowerCase();
  if (/ability scores each increase by 1/.test(lower)) {
    for (const a of ABILITIES) out[a] = 1;
    return out;
  }
  const re = /(strength|dexterity|constitution|intelligence|wisdom|charisma)\s+score(?:s)?\s+increases?\s+by\s+(\d)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(lower))) out[ABILITY_BY_NAME[m[1]]] = Number(m[2]);
  return out;
}
void SKILL_BY_NAME;

const clean = (s: string | null | undefined) => (s ?? '').replace(/\r\n/g, '\n').trim();

function mapSpecies(rows: Json[], packId: string) {
  const byKey = new Map(rows.map((r) => [r.key, r]));
  return rows.map((r) => {
    const parentKey = typeof r.subspecies_of === 'object' && r.subspecies_of ? r.subspecies_of.key : r.subspecies_of;
    const parent = parentKey ? byKey.get(parentKey) : undefined;
    const traits: Json[] = [...(parent?.traits ?? []), ...r.traits];
    const find = (n: string) => traits.find((t) => t.name.toLowerCase() === n)?.desc ?? '';
    const speed = Number(/(\d+)\s*f(ee)?t/.exec(find('speed'))?.[1] ?? 30);
    const dv = /(\d+)\s*f(ee)?t/.exec(find('darkvision'))?.[1];
    const sizeTxt = find('size');
    const size = /small/i.test(sizeTxt) && !/medium/i.test(sizeTxt) ? 'Small' : /small/i.test(sizeTxt) ? 'Medium or Small' : 'Medium';
    return {
      id: r.key,
      name: parent ? `${r.name} (${parent.name})` : r.name,
      packId,
      description: clean(r.desc),
      size,
      speed,
      darkvision: dv ? Number(dv) : undefined,
      abilityBonuses: traits
        .filter((t) => t.name.toLowerCase() === 'ability score increase')
        .map((t) => parseAbilityBonuses(t.desc))
        .reduce((acc: Record<string, number>, b) => { for (const [k, v] of Object.entries(b)) acc[k] = (acc[k] ?? 0) + v; return acc; }, {}),
      traits: traits
        .filter((t) => !['speed', 'size', 'ability score increase', 'age', 'alignment', 'languages'].includes(t.name.toLowerCase()))
        .map((t) => ({ name: t.name, description: clean(t.desc) })),
    };
  });
}

function levelFeatures(features: Json[]) {
  const out: { level: number; name: string; description: string }[] = [];
  for (const f of features) {
    if (f.feature_type !== 'CLASS_LEVEL_FEATURE') continue;
    const levels = [...new Set<number>(f.gained_at.map((g: Json) => g.level))].sort((a, b) => a - b);
    const lvl = levels[0] ?? 1;
    out.push({ level: lvl, name: f.name, description: clean(f.desc) + (levels.length > 1 ? `\n\n(Levels: ${levels.join(', ')})` : '') });
  }
  return out.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}

function mapClasses(rows: Json[], packId: string, edition: '2014' | '2024', skipped: string[]) {
  const classes: Json[] = [];
  const subclasses: Json[] = [];
  for (const r of rows) {
    const parentKey = typeof r.subclass_of === 'object' && r.subclass_of ? r.subclass_of.key : r.subclass_of;
    if (parentKey) {
      subclasses.push({ id: r.key, name: r.name, packId, description: clean(r.desc), classId: parentKey, features: levelFeatures(r.features) });
      continue;
    }
    const meta = metaFor(r.name, edition);
    if (!meta) { skipped.push(`${packId}: class ${r.name}`); continue; }
    const equip = r.features.find((f: Json) => f.feature_type === 'STARTING_EQUIPMENT')?.desc;
    classes.push({ id: r.key, name: r.name, packId, description: clean(r.desc), ...meta, startingEquipment: clean(equip), features: levelFeatures(r.features) });
  }
  return { classes, subclasses };
}

function mapBackgrounds(rows: Json[], packId: string) {
  return rows.map((r) => {
    const b = (t: string) => r.benefits.filter((x: Json) => x.type === t);
    const feature = b('feature')[0];
    return {
      id: r.key, name: r.name, packId,
      description: clean(r.desc) + '\n\n' + r.benefits.map((x: Json) => `**${x.name}:** ${clean(x.desc)}`).join('\n'),
      skillProficiencies: b('skill_proficiency').flatMap((x: Json) => parseSkills(x.desc)),
      toolProficiencies: b('tool_proficiency').map((x: Json) => clean(x.desc)),
      abilityOptions: b('ability_score').flatMap((x: Json) => parseAbilities(x.desc)),
      featName: b('feat')[0]?.desc ? clean(b('feat')[0].desc) : undefined,
      feature: feature ? { name: feature.name, description: clean(feature.desc) } : undefined,
    };
  });
}

function mapFeats(rows: Json[], packId: string) {
  return rows.map((r) => ({
    id: r.key, name: r.name, packId,
    description: [clean(r.desc), ...(r.benefits ?? []).map((b: Json) => `• ${clean(b.desc)}`)].join('\n'),
    prerequisite: r.prerequisite || undefined,
    category: r.type ? String(r.type).toLowerCase() : undefined,
  }));
}

function mapSpells(rows: Json[], packId: string) {
  return rows.map((r) => {
    const comps = [r.verbal && 'V', r.somatic && 'S', r.material && `M${r.material_specified ? ` (${r.material_specified})` : ''}`].filter(Boolean).join(', ');
    return {
      id: r.key, name: r.name, packId, description: clean(r.desc),
      level: r.level, school: r.school?.name ?? '', castingTime: r.casting_time ?? '',
      range: r.range_text ?? '', components: comps, duration: r.duration ?? '',
      concentration: !!r.concentration, ritual: !!r.ritual,
      classes: (r.classes ?? []).map((c: Json) => String(c.name).toLowerCase()),
      higherLevels: clean(r.higher_level) || undefined,
    };
  });
}

function mapItems(rows: Json[], weapons: Json[], armor: Json[], packId: string) {
  const w = new Map(weapons.map((x) => [x.key, x]));
  const a = new Map(armor.map((x) => [x.key, x]));
  return rows.map((r) => {
    const wk = typeof r.weapon === 'object' && r.weapon ? r.weapon.key : r.weapon;
    const ak = typeof r.armor === 'object' && r.armor ? r.armor.key : r.armor;
    const weapon = wk ? w.get(wk) : undefined;
    const arm = ak ? a.get(ak) : undefined;
    const cat = r.category?.key ?? '';
    const isShield = /^shield$/i.test(r.name.trim());
    const type = weapon ? 'weapon' : isShield ? 'shield' : arm ? 'armor' : cat.includes('tool') ? 'tool' : cat.includes('potion') ? 'consumable' : 'gear';
    return {
      id: r.key, name: r.name, packId, description: clean(r.desc), type,
      cost: r.cost ? `${Number(r.cost)} gp` : undefined,
      weight: r.weight ? Number(r.weight) : undefined,
      armor: arm && !isShield ? { base: arm.ac_base, dexCap: arm.ac_add_dexmod ? (arm.ac_cap_dexmod ?? null) : 0, category: arm.category } : undefined,
      weapon: weapon ? {
        damage: weapon.damage_dice, damageType: weapon.damage_type?.name ?? '',
        properties: (weapon.properties ?? []).map((p: Json) => p.property.name + (p.detail ? ` (${p.detail})` : '')),
        category: weapon.is_simple ? 'simple' : 'martial', ranged: (weapon.range ?? 0) > 0 && !(weapon.properties ?? []).some((p: Json) => /thrown/i.test(p.property.name)),
      } : undefined,
    };
  });
}

async function buildDoc(d: DocDef, skipped: string[]) {
  const [species, classes, backgrounds, feats, spells, items, weapons, armor] = await Promise.all(
    ['species', 'classes', 'backgrounds', 'feats', 'spells', 'items', 'weapons', 'armor'].map((e) => fetchAll(e, d.key)),
  );
  const cls = mapClasses(classes, d.id, d.edition, skipped);
  const isCC = ['srd-2014', 'srd-2024', 'bfrd', 'spells-that-dont-suck', 'a5e-ag', 'a5e-ddg', 'a5e-gpg'].includes(d.key);
  return parsePack({
    id: d.id, name: d.name, edition: d.edition, category: d.category,
    license: isCC ? 'CC-BY-4.0' : 'OGL 1.0a',
    attribution: `Content from "${d.name}" via Open5e (open5e.com), document key "${d.key}".` +
      (d.key === 'srd-2014' ? ' This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC, licensed under CC-BY-4.0.' : '') +
      (d.key === 'srd-2024' ? ' This work includes material from the System Reference Document 5.2 ("SRD 5.2") by Wizards of the Coast LLC, licensed under CC-BY-4.0.' : ''),
    url: `https://open5e.com`,
    species: mapSpecies(species, d.id),
    classes: cls.classes,
    subclasses: cls.subclasses,
    backgrounds: mapBackgrounds(backgrounds, d.id),
    feats: mapFeats(feats, d.id),
    spells: mapSpells(spells, d.id),
    items: mapItems(items, weapons, armor, d.id),
  });
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const skipped: string[] = [];
  const index: string[] = [];
  for (const d of DOCS) {
    const pack = await buildDoc(d, skipped);
    writeFileSync(join(OUT, `${d.id}.json`), JSON.stringify(pack));
    index.push(d.id);
    console.log(`${d.id}: species ${pack.species.length}, classes ${pack.classes.length}, subclasses ${pack.subclasses.length}, backgrounds ${pack.backgrounds.length}, feats ${pack.feats.length}, spells ${pack.spells.length}, items ${pack.items.length}`);
  }
  if (skipped.length) console.log('Skipped (no class metadata):', skipped.join('; '));
  void CLASS_META;
}

if (process.argv[1]?.endsWith('build-packs.ts')) main().catch((e) => { console.error(e); process.exit(1); });
