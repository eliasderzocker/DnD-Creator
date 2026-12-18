import { parsePack } from '../model/schema';
import type { Pack, EntityKind } from '../model/types';

const ENTITY_KINDS: EntityKind[] = ['species', 'classes', 'subclasses', 'backgrounds', 'feats', 'spells', 'items'];

const modules = import.meta.glob('../../data/packs/*.json', { eager: true, import: 'default' });

let bundled: Pack[] | null = null;
export function loadBundledPacks(): Pack[] {
  if (!bundled) {
    bundled = Object.values(modules).map((m) => m as Pack);
    const order = { core: 0, expanded: 1, legacy: 2, thirdparty: 3, homebrew: 4 } as const;
    bundled.sort((a, b) => order[a.category] - order[b.category] || a.name.localeCompare(b.name));
  }
  return bundled;
}

export type ImportResult = { ok: true; pack: Pack } | { ok: false; error: string };

/** Validates a user-supplied pack. Entity packIds are rewritten to the pack's id. */
export function importPack(text: string, existingIds: string[] = []): ImportResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (e) {
    return { ok: false, error: `Ungültiges JSON: ${(e as Error).message}` };
  }
  let pack: Pack;
  try {
    pack = parsePack(json);
  } catch (e) {
    const issues = (e as { issues?: { path: (string | number)[]; message: string }[] }).issues;
    const msg = issues ? issues.slice(0, 5).map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ') : String(e);
    return { ok: false, error: `Paket ungültig – ${msg}` };
  }
  if (existingIds.includes(pack.id)) return { ok: false, error: `Ein Paket mit der ID "${pack.id}" existiert bereits.` };
  for (const k of ENTITY_KINDS) {
    (pack[k] as { packId: string }[]) = pack[k].map((e) => ({ ...e, packId: pack.id }));
  }
  return { ok: true, pack };
}

export function editionConflicts(enabled: Pack[]): string[] {
  const out: string[] = [];
  const eds = new Set(enabled.map((p) => p.edition));
  if (eds.size > 1)
    out.push('Pakete für 5e (2014) und 5.5e (2024) sind gleichzeitig aktiv. Der Builder zeigt jedem Charakter nur Inhalte seiner Edition – unter „Grundlagen“ kannst du beide einblenden, Regeln können sich dann widersprechen.');
  const legacy = enabled.filter((p) => p.category === 'legacy');
  if (legacy.length)
    out.push(`Legacy/Noncore-Inhalte aktiv (${legacy.map((p) => p.name).join(', ')}): diese können mit den Core-Regeln kollidieren.`);
  return out;
}
