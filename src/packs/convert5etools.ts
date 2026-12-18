/** Converts 5etools-style homebrew JSON (community format) into a DnD-Creator pack. */
import type { PackCategory } from '../model/types';
import { SKILLS } from '../model/schema';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type J = any;

const KINDS = ['spell', 'race', 'feat', 'background', 'item', 'baseitem', 'subclass'];

export function looksLike5etools(json: J): boolean {
  return !!json && typeof json === 'object' && ('_meta' in json || KINDS.some((k) => Array.isArray(json[k]))) && !('edition' in json && 'category' in json);
}

export function stripTags(s: string): string {
  return s.replace(/\{@\w+ ([^}]*)\}/g, (_m, inner: string) => {
    const parts = inner.split('|');
    return parts.length >= 3 && parts[2] ? parts[2] : parts[0];
  });
}

export function entriesToText(entries: J, depth = 0): string {
  if (entries == null) return '';
  if (typeof entries === 'string') return stripTags(entries);
  if (Array.isArray(entries)) return entries.map((e) => entriesToText(e, depth)).filter(Boolean).join('\n\n');
  if (typeof entries === 'object') {
    if (entries.type === 'list') return (entries.items ?? []).map((i: J) => '• ' + entriesToText(typeof i === 'object' && i.entry ? i.entry : i, depth + 1)).join('\n');
    if (entries.type === 'table') {
      const rows = (entries.rows ?? []).map((r: J[]) => r.map((c) => entriesToText(c)).join(' | '));
      return [entries.caption, (entries.colLabels ?? []).map(stripTags).join(' | '), ...rows].filter(Boolean).join('\n');
    }
    const body = entriesToText(entries.entries ?? entries.entry ?? entries.items, depth + 1);
    return entries.name ? `**${stripTags(entries.name)}.** ${body}` : body;
  }
  return '';
}

const SCHOOL: Record<string, string> = { A: 'Abjuration', C: 'Conjuration', D: 'Divination', E: 'Enchantment', V: 'Evocation', I: 'Illusion', N: 'Necromancy', T: 'Transmutation' };
const DMG: Record<string, string> = { A: 'Acid', B: 'Bludgeoning', C: 'Cold', F: 'Fire', O: 'Force', L: 'Lightning', N: 'Necrotic', P: 'Piercing', I: 'Poison', Y: 'Psychic', R: 'Radiant', S: 'Slashing', T: 'Thunder' };
const PROP: Record<string, string> = { A: 'Ammunition', F: 'Finesse', H: 'Heavy', L: 'Light', LD: 'Loading', R: 'Reach', S: 'Special', T: 'Thrown', '2H': 'Two-Handed', V: 'Versatile' };
const SIZE: Record<string, string> = { T: 'Tiny', S: 'Small', M: 'Medium', L: 'Large', H: 'Huge', G: 'Gargantuan' };
const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function time(t: J): string {
  const x = t?.[0];
  return x ? `${x.number} ${x.unit}${x.number > 1 ? 's' : ''}${x.condition ? `, ${stripTags(x.condition)}` : ''}` : '';
}
function range(r: J): string {
  if (!r) return '';
  const d = r.distance;
  if (!d) return r.type ?? '';
  if (['self', 'touch', 'sight', 'unlimited'].includes(d.type)) return d.type[0].toUpperCase() + d.type.slice(1);
  const base = `${d.amount} ${d.type}`;
  return r.type && r.type !== 'point' ? `Self (${d.amount}-${d.type.replace(/s$/, '')} ${r.type})` : base;
}
function duration(ds: J): { text: string; conc: boolean } {
  const d = ds?.[0];
  if (!d) return { text: '', conc: false };
  if (d.type === 'instant') return { text: 'Instantaneous', conc: false };
  if (d.type === 'permanent') return { text: 'Until dispelled', conc: false };
  if (d.type === 'special') return { text: 'Special', conc: false };
  const amt = d.duration?.amount ?? 1;
  const unit = `${d.duration?.type ?? ''}${amt > 1 ? 's' : ''}`;
  return { text: `${d.concentration ? 'Concentration, up to ' : ''}${amt} ${unit}`, conc: !!d.concentration };
}
function components(c: J): string {
  if (!c) return '';
  const m = c.m ? `M (${typeof c.m === 'string' ? c.m : c.m.text})` : '';
  return [c.v && 'V', c.s && 'S', m].filter(Boolean).join(', ');
}
function prereq(p: J): string | undefined {
  if (!Array.isArray(p) || !p.length) return undefined;
  return p
    .map((x: J) => {
      const out: string[] = [];
      for (const ab of x.ability ?? []) for (const [k, v] of Object.entries(ab)) out.push(`${k[0].toUpperCase()}${k.slice(1)} ${v}`);
      if (x.level) out.push(`Level ${typeof x.level === 'object' ? x.level.level : x.level}`);
      if (x.spellcasting) out.push('Spellcasting');
      if (x.other) out.push(stripTags(x.other));
      if (x.race) out.push(x.race.map((r: J) => r.name).join(' or '));
      return out.join(', ');
    })
    .filter(Boolean)
    .join(' or ') || undefined;
}
function skills(list: J): string[] {
  const out: string[] = [];
  for (const obj of list ?? []) for (const k of Object.keys(obj)) {
    const s = k.replace(/ /g, '-');
    if ((SKILLS as readonly string[]).includes(s)) out.push(s);
  }
  return out;
}
function cost(cp: number | undefined): string | undefined {
  if (!cp) return undefined;
  return cp % 100 === 0 ? `${cp / 100} gp` : cp % 10 === 0 ? `${cp / 10} sp` : `${cp} cp`;
}

export function convert5etools(json: J, category: PackCategory = 'homebrew', edition: '2014' | '2024' = '2014') {
  const src = json._meta?.sources?.[0] ?? {};
  const packId = `5et-${slug(src.json ?? src.full ?? 'homebrew')}`;
  const id = (kind: string, name: string) => `${packId}:${kind}:${slug(name)}`;
  const base = (kind: string, x: J) => ({ id: id(kind, x.name), name: x.name, packId });

  const spells = (json.spell ?? []).map((s: J) => {
    const d = duration(s.duration);
    return {
      ...base('spell', s), level: s.level ?? 0, school: SCHOOL[s.school] ?? s.school ?? '', castingTime: time(s.time),
      range: range(s.range), components: components(s.components), duration: d.text, concentration: d.conc,
      ritual: !!s.meta?.ritual, description: entriesToText(s.entries),
      higherLevels: s.entriesHigherLevel ? entriesToText(s.entriesHigherLevel).replace(/^\*\*[^*]+\*\*\s*/, '') : undefined,
      classes: (s.classes?.fromClassList ?? []).map((c: J) => String(c.name).toLowerCase()),
    };
  });

  const species = (json.race ?? []).map((r: J) => {
    const bonuses: Record<string, number> = {};
    for (const [k, v] of Object.entries(r.ability?.[0] ?? {})) if (typeof v === 'number') bonuses[k] = v;
    const traits = (r.entries ?? []).filter((e: J) => typeof e === 'object' && e.name).map((e: J) => ({ name: e.name, description: entriesToText(e.entries) }));
    return {
      ...base('race', r), description: entriesToText((r.entries ?? []).filter((e: J) => typeof e === 'string')),
      size: (r.size ?? ['M']).map((s: string) => SIZE[s] ?? s).join(' or '),
      speed: typeof r.speed === 'number' ? r.speed : r.speed?.walk ?? 30,
      darkvision: r.darkvision, abilityBonuses: bonuses, traits,
    };
  });

  const feats = (json.feat ?? []).map((f: J) => ({ ...base('feat', f), description: entriesToText(f.entries), prerequisite: prereq(f.prerequisite) }));

  const backgrounds = (json.background ?? []).map((b: J) => ({
    ...base('background', b), description: entriesToText(b.entries), skillProficiencies: skills(b.skillProficiencies),
    toolProficiencies: (b.toolProficiencies ?? []).flatMap((t: J) => Object.keys(t)),
  }));

  const items = [...(json.item ?? []), ...(json.baseitem ?? [])].map((i: J) => {
    const t = String(i.type ?? '').split('|')[0];
    const armorCat = ({ LA: 'light', MA: 'medium', HA: 'heavy' } as Record<string, 'light' | 'medium' | 'heavy'>)[t];
    const isWeapon = t === 'M' || t === 'R' || !!i.weaponCategory;
    return {
      ...base('item', i), description: entriesToText(i.entries),
      type: isWeapon ? 'weapon' : t === 'S' ? 'shield' : armorCat ? 'armor' : t === 'AT' || t === 'T' || t === 'INS' || t === 'GS' ? 'tool' : t === 'P' ? 'consumable' : 'gear',
      cost: cost(i.value), weight: i.weight,
      armor: armorCat ? { base: i.ac ?? 10, dexCap: armorCat === 'light' ? null : armorCat === 'medium' ? 2 : 0, category: armorCat } : undefined,
      weapon: isWeapon ? {
        damage: i.dmg1 ?? '', damageType: DMG[i.dmgType] ?? i.dmgType ?? '',
        properties: (i.property ?? []).map((p: J) => { const k = String(typeof p === 'string' ? p : p.uid).split('|')[0]; return PROP[k] ?? k; }),
        category: i.weaponCategory === 'martial' ? 'martial' : 'simple', ranged: t === 'R',
      } : undefined,
    };
  });

  const subFeatures: J[] = json.subclassFeature ?? [];
  const subclasses = (json.subclass ?? []).map((s: J) => ({
    ...base('subclass', s), description: entriesToText(s.entries),
    classId: `${edition === '2024' ? 'srd-2024' : 'srd'}_${slug(s.className)}`,
    features: subFeatures
      .filter((f) => f.className === s.className && f.subclassShortName === s.shortName)
      .map((f) => ({ level: f.level ?? 1, name: f.name, description: entriesToText(f.entries) }))
      .sort((a, b) => a.level - b.level),
  }));

  return {
    id: packId, name: src.full ?? src.json ?? 'Homebrew', edition, category,
    license: 'Siehe Originalquelle', url: src.url,
    attribution: `${src.full ?? 'Homebrew'}${src.authors?.length ? ` von ${src.authors.join(', ')}` : ''}${src.url ? ` (${src.url})` : ''} – konvertiert aus dem 5etools-Homebrew-Format.`,
    species, classes: [], subclasses, backgrounds, feats, spells, items,
  };
}
