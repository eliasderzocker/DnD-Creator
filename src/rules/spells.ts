import type { Character, ClassDef, Pack } from '../model/types';
import { findEntity } from '../packs/query';
import { mod } from './abilities';
import { totalScores } from './derive';

/** Multiclass spellcaster slot table (PHB/SRD), index = caster level - 1. */
const FULL_TABLE: number[][] = [
  [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

export interface SlotInfo { slots: number[]; pact?: { level: number; count: number } }

function resolved(c: Character, packs: Pack[]) {
  return c.classes
    .map((cl) => ({ cl, def: findEntity('classes', cl.classId, packs) as ClassDef | undefined }))
    .filter((x): x is { cl: (typeof c.classes)[number]; def: ClassDef } => !!x.def);
}

export function spellSlots(c: Character, packs: Pack[]): SlotInfo {
  const list = resolved(c, packs);
  const casters = list.filter((x) => x.def.spellcasting && x.def.spellcasting.progression !== 'pact');
  const multi = casters.length > 1;
  let casterLevel = 0;
  for (const { cl, def } of casters) {
    const p = def.spellcasting!.progression;
    const lvl = cl.level;
    if (p === 'full') casterLevel += lvl;
    else {
      const div = p === 'half' ? 2 : 3;
      if (c.edition === '2024') casterLevel += Math.ceil(lvl / div);
      else if (multi) casterLevel += Math.floor(lvl / div);
      else casterLevel += lvl < div ? 0 : Math.ceil(lvl / div);
    }
  }
  const out: SlotInfo = { slots: casterLevel > 0 ? [...FULL_TABLE[Math.min(20, casterLevel) - 1]] : [] };
  const pact = list.find((x) => x.def.spellcasting?.progression === 'pact');
  if (pact) {
    const l = pact.cl.level;
    out.pact = { level: Math.min(5, Math.ceil(l / 2)), count: l >= 17 ? 4 : l >= 11 ? 3 : l >= 2 ? 2 : 1 };
  }
  return out;
}

export function spellLimits(c: Character, packs: Pack[]): { cantrips: number; spells: number } {
  const scores = totalScores(c, packs);
  let cantrips = 0;
  let spells = 0;
  for (const { cl, def } of resolved(c, packs)) {
    const sc = def.spellcasting;
    if (!sc) continue;
    const i = Math.min(20, cl.level) - 1;
    cantrips += sc.cantripsKnown?.[i] ?? 0;
    if (sc.spellsKnown) spells += sc.spellsKnown[i] ?? 0;
    else {
      const casterLvl = sc.progression === 'full' ? cl.level : Math.floor(cl.level / (sc.progression === 'half' ? 2 : 3));
      if (casterLvl > 0) spells += Math.max(1, mod(scores[sc.ability]) + casterLvl);
    }
  }
  return { cantrips, spells };
}
