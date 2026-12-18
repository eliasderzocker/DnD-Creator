import type { Character, ClassDef, Item, Spell, Subclass, Story, Feat } from '../../model/types';
import { useSettings, allPacks } from '../../store/settings';
import { deriveStats } from '../../rules/derive';
import { fmtMod } from '../../rules/abilities';
import { findEntity } from '../../packs/query';
import { ABILITIES } from '../../model/schema';
import { ABILITY_LABEL, ABILITY_NAME_DE, SKILL_LABEL } from '../builder/labels';
import { STORY_LABELS } from '../../ai/prompts';

export function PrintSheet({ character: c }: { character: Character }) {
  const packs = allPacks(useSettings());
  const d = deriveStats(c, packs);
  const sp = findEntity('species', c.speciesId, packs);
  const bg = findEntity('backgrounds', c.backgroundId, packs);
  const classes = c.classes.map((cl) => ({ cl, def: findEntity('classes', cl.classId, packs) as ClassDef | undefined, sub: findEntity('subclasses', cl.subclassId, packs) as Subclass | undefined }));
  const features = classes.flatMap(({ cl, def, sub }) => [...(def?.features ?? []), ...(sub?.features ?? [])].filter((f) => f.level <= cl.level));
  const spells = c.spellIds.map((id) => findEntity('spells', id, packs) as Spell | undefined).filter(Boolean).sort((a, b) => a!.level - b!.level) as Spell[];
  const items = c.inventory.map((i) => ({ ...i, item: findEntity('items', i.itemId, packs) as Item | undefined }));
  const feats = c.featIds.map((id) => findEntity('feats', id, packs) as Feat | undefined).filter(Boolean) as Feat[];

  return (
    <div>
      <div className="row no-print" style={{ justifyContent: 'center', marginTop: 12 }}>
        <a className="button ghost" href={`#/char/${c.id}/review`}>← Zurück</a>
        <button onClick={() => window.print()}>Drucken / als PDF speichern</button>
      </div>
      <div className="sheet">
        <h1>{c.name}</h1>
        <p>{[sp?.name, classes.map(({ cl, def, sub }) => `${def?.name ?? '?'} ${cl.level}${sub ? ` (${sub.name})` : ''}`).join(' / '), bg?.name, c.alignment].filter(Boolean).join(' · ')} · Stufe {d.level} · {c.edition === '2014' ? '5e' : '5.5e'}</p>
        <div className="cols">
          <div>
            <div className="abil-grid">
              {ABILITIES.map((a) => <div key={a} className="abil"><div className="k">{ABILITY_NAME_DE[a]}</div><div className="m">{fmtMod(d.mods[a])}</div><div>{d.scores[a]}</div></div>)}
            </div>
            <div className="box">
              <h3>Rettungswürfe</h3>
              {ABILITIES.map((a) => <div key={a} className="kv"><span>{d.saveProficiencies.includes(a) ? '●' : '○'} {ABILITY_LABEL[a]}</span><span>{fmtMod(d.saves[a])}</span></div>)}
            </div>
          </div>
          <div>
            <div className="box">
              <div className="kv"><span>Rüstungsklasse</span><strong>{d.ac}</strong></div>
              <div className="kv"><span>Trefferpunkte</span><strong>{d.maxHp}</strong></div>
              <div className="kv"><span>Initiative</span><strong>{fmtMod(d.initiative)}</strong></div>
              <div className="kv"><span>Bewegung</span><strong>{d.speed} ft</strong></div>
              <div className="kv"><span>Übungsbonus</span><strong>{fmtMod(d.profBonus)}</strong></div>
              <div className="kv"><span>Passive Wahrnehmung</span><strong>{d.passivePerception}</strong></div>
              {d.spellSaveDc !== undefined && <div className="kv"><span>Zauber-SG / Angriff</span><strong>{d.spellSaveDc} / {fmtMod(d.spellAttack!)}</strong></div>}
              {d.spellSlots.length > 0 && <div className="kv"><span>Zauberplätze</span><strong>{d.spellSlots.map((n, i) => `${i + 1}:${n}`).join(' ')}</strong></div>}
              {d.pactSlots && <div className="kv"><span>Paktmagie</span><strong>{d.pactSlots.count}× Grad {d.pactSlots.level}</strong></div>}
            </div>
            <div className="box">
              <h3>Ausrüstung</h3>
              {items.map((i) => <div key={i.itemId} className="kv"><span>{i.qty > 1 ? `${i.qty}× ` : ''}{i.item?.name ?? i.itemId}{i.equipped ? ' (angelegt)' : ''}</span><span className="muted">{i.item?.weapon ? `${i.item.weapon.damage} ${i.item.weapon.damageType}` : ''}</span></div>)}
            </div>
          </div>
          <div className="box">
            <h3>Fertigkeiten</h3>
            {Object.entries(d.skills).map(([s, v]) => <div key={s} className="kv"><span>{d.skillProficiencies.includes(s as never) ? '●' : '○'} {SKILL_LABEL[s as keyof typeof SKILL_LABEL]}</span><span>{fmtMod(v)}</span></div>)}
          </div>
        </div>
        <div className="box">
          <h3>Merkmale & Feats</h3>
          {sp?.traits.map((t) => <p key={t.name}><strong>{t.name}.</strong> {t.description.slice(0, 300)}{t.description.length > 300 ? '…' : ''}</p>)}
          {features.map((f, i) => <p key={i}><strong>{f.name} ({f.level}).</strong> {f.description.slice(0, 300)}{f.description.length > 300 ? '…' : ''}</p>)}
          {feats.map((f) => <p key={f.id}><strong>Feat: {f.name}.</strong> {f.description.slice(0, 300)}</p>)}
        </div>
        {spells.length > 0 && (
          <div className="box page-break">
            <h3>Zauber</h3>
            {spells.map((s) => <p key={s.id}><strong>{s.name}</strong> <span className="muted">({s.level === 0 ? 'Zaubertrick' : `Grad ${s.level}`}, {s.school}; {s.castingTime}; {s.range}; {s.duration})</span> {s.description.slice(0, 250)}{s.description.length > 250 ? '…' : ''}</p>)}
          </div>
        )}
        <div className="box page-break">
          <h3>Persönlichkeit & Geschichte</h3>
          {(Object.keys(STORY_LABELS) as (keyof Story)[]).filter((k) => c.story[k]).map((k) => <p key={k}><strong>{STORY_LABELS[k]}:</strong> {c.story[k]}</p>)}
        </div>
      </div>
    </div>
  );
}
