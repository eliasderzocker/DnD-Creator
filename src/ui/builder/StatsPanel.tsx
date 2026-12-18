import type { Character } from '../../model/types';
import { ABILITIES } from '../../model/schema';
import { deriveStats } from '../../rules/derive';
import { fmtMod } from '../../rules/abilities';
import { findEntity } from '../../packs/query';
import { useBuilder } from './useBuilder';
import { ABILITY_LABEL, SKILL_LABEL } from './labels';
import { EditionBadge } from '../components';

export function StatsPanel({ character }: { character: Character }) {
  const { c, packs } = useBuilder(character);
  const d = deriveStats(c, packs);
  const species = findEntity('species', c.speciesId, packs);
  const cls = c.classes.map((x) => `${findEntity('classes', x.classId, packs)?.name ?? '?'} ${x.level}`).join(' / ');
  return (
    <aside className="stats-panel card">
      <h3>{c.name || 'Unbenannt'} <EditionBadge edition={c.edition} /></h3>
      <p className="muted small">{[species?.name, cls || 'keine Klasse'].filter(Boolean).join(' · ')}</p>
      <div className="abil-grid">
        {ABILITIES.map((a) => (
          <div key={a} className="abil"><div className="k">{ABILITY_LABEL[a]}</div><div className="m">{fmtMod(d.mods[a])}</div><div className="small">{d.scores[a]}</div></div>
        ))}
      </div>
      <div style={{ marginTop: 10 }}>
        <div className="kv"><span>Trefferpunkte</span><strong>{d.maxHp}</strong></div>
        <div className="kv"><span>Rüstungsklasse</span><strong>{d.ac}</strong></div>
        <div className="kv"><span>Initiative</span><strong>{fmtMod(d.initiative)}</strong></div>
        <div className="kv"><span>Bewegung</span><strong>{d.speed} ft</strong></div>
        <div className="kv"><span>Übungsbonus</span><strong>{fmtMod(d.profBonus)}</strong></div>
        <div className="kv"><span>Passive Wahrnehmung</span><strong>{d.passivePerception}</strong></div>
        {d.spellSaveDc !== undefined && <div className="kv"><span>Zauber-SG / Angriff</span><strong>{d.spellSaveDc} / {fmtMod(d.spellAttack!)}</strong></div>}
        {d.spellSlots.length > 0 && <div className="kv"><span>Zauberplätze</span><strong>{d.spellSlots.join(' · ')}</strong></div>}
        {d.pactSlots && <div className="kv"><span>Paktplätze</span><strong>{d.pactSlots.count}× Grad {d.pactSlots.level}</strong></div>}
      </div>
      <details style={{ marginTop: 8 }}>
        <summary className="small">Rettungswürfe & Fertigkeiten</summary>
        {ABILITIES.map((a) => <div key={a} className="kv small"><span>{d.saveProficiencies.includes(a) ? '● ' : '○ '}{ABILITY_LABEL[a]}</span><span>{fmtMod(d.saves[a])}</span></div>)}
        {Object.entries(d.skills).map(([s, v]) => <div key={s} className="kv small"><span>{d.skillProficiencies.includes(s as never) ? '● ' : '○ '}{SKILL_LABEL[s as keyof typeof SKILL_LABEL]}</span><span>{fmtMod(v)}</span></div>)}
      </details>
      {d.missing.length > 0 && <p className="error small">Nicht gefunden (Quelle entfernt?): {d.missing.join(', ')}</p>}
    </aside>
  );
}
