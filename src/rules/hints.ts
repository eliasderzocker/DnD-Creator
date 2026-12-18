import type { Background, Character, ClassDef, Item, Pack, Spell } from '../model/types';
import { findEntity } from '../packs/query';
import { deriveStats } from './derive';
import { spellLimits } from './spells';
import { fmtMod } from './abilities';

export interface Hint { level: 'warn' | 'info'; text: string }

const UP = (a: string) => a.toUpperCase();

export function buildHints(c: Character, packs: Pack[]): Hint[] {
  const out: Hint[] = [];
  const d = deriveStats(c, packs);
  const classes = c.classes.map((cl) => ({ cl, def: findEntity('classes', cl.classId, packs) as ClassDef | undefined }));
  const main = classes[0]?.def;

  if (!c.speciesId) out.push({ level: 'info', text: 'Noch keine Spezies gewählt.' });
  if (!classes.length) out.push({ level: 'info', text: 'Noch keine Klasse gewählt.' });
  if (!c.backgroundId) out.push({ level: 'info', text: 'Noch kein Hintergrund gewählt.' });
  if (d.missing.length) out.push({ level: 'warn', text: `Einige Auswahlen stammen aus Quellen, die nicht mehr vorhanden sind: ${d.missing.join(', ')}` });
  if (d.level > 20) out.push({ level: 'warn', text: `Gesamtstufe ${d.level} – das Maximum ist 20.` });

  for (const { cl, def } of classes) {
    if (!def) continue;
    if (cl.level >= def.subclassLevel && !cl.subclassId) out.push({ level: 'info', text: `${def.name}: Ab Stufe ${def.subclassLevel} wählst du eine Unterklasse.` });
    const sc = def.spellcasting;
    if (sc && d.mods[sc.ability] < 2) out.push({ level: 'warn', text: `${def.name} zaubert mit ${UP(sc.ability)}, aber dein Modifikator ist nur ${fmtMod(d.mods[sc.ability])}. Zauber-SG und Angriffe werden oft verfehlen.` });
    if (!sc && def.primaryAbility.length && def.primaryAbility.every((a) => d.mods[a] < 2))
      out.push({ level: 'warn', text: `${def.name} lebt von ${def.primaryAbility.map(UP).join(' oder ')} – dort hast du keinen Modifikator von mindestens +2.` });
  }

  if (main) {
    const picked = c.skillProficiencies.filter((s) => main.skillChoices.from.includes(s)).length;
    if (picked < main.skillChoices.count) out.push({ level: 'info', text: `Du kannst noch ${main.skillChoices.count - picked} Fertigkeit(en) deiner Klasse wählen.` });
  }

  if (d.mods.con < 0) out.push({ level: 'warn', text: `Negativer CON-Modifikator (${fmtMod(d.mods.con)}): Du verlierst Trefferpunkte pro Stufe und Konzentration bricht leicht.` });

  const armorProfs = main?.armorProficiencies ?? [];
  for (const inv of c.inventory.filter((i) => i.equipped)) {
    const it = findEntity('items', inv.itemId, packs) as Item | undefined;
    if (!it) continue;
    if (it.type === 'armor' && it.armor && main && !armorProfs.includes(it.armor.category))
      out.push({ level: 'warn', text: `${it.name}: ${main.name} ist in ${it.armor.category} armor nicht geübt (Nachteil auf STR/DEX-Würfe, kein Zaubern).` });
    if (it.type === 'shield' && main && !armorProfs.includes('shield')) out.push({ level: 'warn', text: `${it.name}: Keine Übung mit Schilden.` });
  }
  if (main && (main.hitDie >= 10) && d.ac < 14) out.push({ level: 'info', text: `Rüstungsklasse ${d.ac} ist niedrig für eine Frontlinien-Klasse – Rüstung oder Schild angelegt?` });

  const lim = spellLimits(c, packs);
  const chosen = c.spellIds.map((id) => findEntity('spells', id, packs) as Spell | undefined).filter(Boolean) as Spell[];
  const nC = chosen.filter((s) => s.level === 0).length;
  const nS = chosen.length - nC;
  if (lim.cantrips + lim.spells > 0 && (nC < lim.cantrips || nS < lim.spells))
    out.push({ level: 'info', text: `Noch offen: ${Math.max(0, lim.cantrips - nC)} Zaubertricks und ${Math.max(0, lim.spells - nS)} Zauber.` });
  if (nC > lim.cantrips || (lim.spells > 0 && nS > lim.spells)) out.push({ level: 'warn', text: 'Mehr Zauber gewählt als erlaubt.' });

  const bg = findEntity('backgrounds', c.backgroundId, packs) as Background | undefined;
  if (c.edition === '2024' && bg?.abilityOptions.length && Object.values(c.bonuses).every((v) => v === 0))
    out.push({ level: 'info', text: `5.5e: Dein Hintergrund ${bg.name} gibt +2/+1 oder +1/+1/+1 auf ${bg.abilityOptions.map(UP).join(', ')} – im Schritt „Attribute“ übernehmen.` });

  const strongSaves = ['con', 'dex', 'wis'] as const;
  if (classes.length && !strongSaves.some((a) => d.saveProficiencies.includes(a)))
    out.push({ level: 'info', text: 'Du bist in keinem der häufigen Rettungswürfe (CON/DEX/WIS) geübt – ein Feat wie Resilient kann helfen.' });

  return out;
}
