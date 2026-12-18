import { useMemo, useState } from 'react';
import type { Background, Character, ClassDef, Feat, Item, Spell } from '../../model/types';
import { useBuilder } from './useBuilder';
import { OptionPicker } from './OptionPicker';
import { SourceTag } from '../components';
import { findEntity } from '../../packs/query';
import { SKILL_LABEL } from './labels';
import { spellLimits, spellSlots } from '../../rules/spells';

export function BackgroundStep({ character }: { character: Character }) {
  const { c, update, options, packs, isEnabled } = useBuilder(character);
  const bg = findEntity('backgrounds', c.backgroundId, packs) as Background | undefined;
  const feats = options('feats');
  const suggested = bg?.featName ? feats.find((f) => bg.featName!.toLowerCase().startsWith(f.name.toLowerCase())) : undefined;
  return (
    <div>
      <h1>Hintergrund</h1>
      <p className="muted">Der Hintergrund erzählt, was dein Charakter vor dem Abenteurerleben gemacht hat – und gibt Fertigkeiten{c.edition === '2024' ? ', Attributsboni und ein Origin-Feat' : ''}.</p>
      <OptionPicker<Background>
        items={options('backgrounds')}
        selectedId={c.backgroundId}
        onSelect={(b) => update({ backgroundId: b.id })}
        packs={packs}
        isEnabled={isEnabled}
        summary={(b) => [b.skillProficiencies.map((s) => SKILL_LABEL[s]).join(', '), b.featName].filter(Boolean).join(' · ')}
        emptyText="Keine Hintergründe in den aktiven Quellen. Aktiviere z. B. Tome of Heroes oder Level Up A5e unter „Quellen“ (und „beide Editionen anzeigen“ in den Grundlagen) – oder schreibe deinen eigenen in der Geschichte."
      />
      {suggested && !c.featIds.includes(suggested.id) && (
        <div className="banner info row">
          Dein Hintergrund gewährt das Feat <strong>{bg!.featName}</strong>.
          <button onClick={() => update({ featIds: [...c.featIds, suggested.id] })}>Feat hinzufügen</button>
        </div>
      )}
      <FeatPicker character={c} feats={feats} />
    </div>
  );
}

function FeatPicker({ character, feats }: { character: Character; feats: Feat[] }) {
  const { c, update, packs, isEnabled } = useBuilder(character);
  const [q, setQ] = useState('');
  const chosen = c.featIds.map((id) => findEntity('feats', id, packs) as Feat | undefined);
  const list = feats.filter((f) => !q || f.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <section className="card">
      <h2>Feats</h2>
      {chosen.length === 0 && <p className="muted">Noch keine Feats. 5e: optional statt Attributserhöhung (ab Stufe 4). 5.5e: ein Origin-Feat aus dem Hintergrund, weitere ab Stufe 4.</p>}
      {c.featIds.map((id, i) => (
        <div key={id} className="option-row selected">
          <span className="grow"><strong>{chosen[i]?.name ?? id}</strong> {chosen[i]?.prerequisite && <span className="muted small">({chosen[i]!.prerequisite})</span>}</span>
          {chosen[i] && <SourceTag packId={chosen[i]!.packId} packs={packs} enabled={isEnabled(chosen[i]!.packId)} />}
          <button className="ghost small" onClick={() => update({ featIds: c.featIds.filter((x) => x !== id) })}>Entfernen</button>
        </div>
      ))}
      <details>
        <summary>Feat hinzufügen ({feats.length} verfügbar)</summary>
        <input type="search" placeholder="Feat suchen…" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: '100%', margin: '8px 0' }} />
        <div className="option-list">
          {list.slice(0, 80).map((f) => (
            <details key={f.id} className="option-row" style={{ display: 'block' }}>
              <summary className="row">
                <span className="grow"><strong>{f.name}</strong> {f.category && <span className="muted small">{f.category}</span>} {f.prerequisite && <span className="muted small">· {f.prerequisite}</span>}</span>
                <SourceTag packId={f.packId} packs={packs} />
                <button className="small" disabled={c.featIds.includes(f.id)} onClick={(e) => { e.preventDefault(); update({ featIds: [...c.featIds, f.id] }); }}>Hinzufügen</button>
              </summary>
              <p className="detail small">{f.description}</p>
            </details>
          ))}
        </div>
      </details>
    </section>
  );
}

export function EquipmentStep({ character }: { character: Character }) {
  const { c, update, options, packs } = useBuilder(character);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const cls = findEntity('classes', c.classes[0]?.classId, packs) as ClassDef | undefined;
  const bg = findEntity('backgrounds', c.backgroundId, packs) as Background | undefined;
  const items = options('items');
  const list = items.filter((i) => (!q || i.name.toLowerCase().includes(q.toLowerCase())) && (!type || i.type === type)).sort((a, b) => a.name.localeCompare(b.name));
  const setInv = (inv: Character['inventory']) => update({ inventory: inv });
  const add = (it: Item) => {
    const ex = c.inventory.find((x) => x.itemId === it.id);
    setInv(ex ? c.inventory.map((x) => (x.itemId === it.id ? { ...x, qty: x.qty + 1 } : x)) : [...c.inventory, { itemId: it.id, qty: 1, equipped: it.type === 'armor' || it.type === 'shield' || it.type === 'weapon' }]);
  };
  return (
    <div>
      <h1>Ausrüstung</h1>
      {(cls?.startingEquipment || bg) && (
        <div className="banner info small">
          {cls?.startingEquipment && <p><strong>Startausrüstung {cls.name}:</strong> <span className="detail">{cls.startingEquipment}</span></p>}
          {bg && /equipment/i.test(bg.description) && <p><strong>Hintergrund:</strong> siehe Beschreibung von {bg.name}.</p>}
        </div>
      )}
      <section className="card">
        <h2>Inventar</h2>
        {c.inventory.length === 0 && <p className="muted">Noch leer. Füge unten Gegenstände hinzu. Angelegte Rüstung und Schilde fliessen in die Rüstungsklasse ein.</p>}
        {c.inventory.map((inv) => {
          const it = findEntity('items', inv.itemId, packs) as Item | undefined;
          return (
            <div key={inv.itemId} className="option-row">
              <span className="grow"><strong>{it?.name ?? inv.itemId}</strong> <span className="muted small">{it?.weapon ? `${it.weapon.damage} ${it.weapon.damageType}` : it?.armor ? `AC ${it.armor.base} (${it.armor.category})` : it?.type}</span></span>
              <label className="small"><input type="checkbox" checked={inv.equipped} onChange={() => setInv(c.inventory.map((x) => (x === inv ? { ...x, equipped: !x.equipped } : x)))} /> angelegt</label>
              <input type="number" min={1} value={inv.qty} style={{ width: 60 }} onChange={(e) => setInv(c.inventory.map((x) => (x === inv ? { ...x, qty: Math.max(1, Number(e.target.value)) } : x)))} aria-label="Anzahl" />
              <button className="ghost small" onClick={() => setInv(c.inventory.filter((x) => x !== inv))}>✕</button>
            </div>
          );
        })}
      </section>
      <section className="card">
        <h2>Gegenstände</h2>
        <div className="searchbar">
          <input type="search" placeholder="Gegenstand suchen…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Typ">
            <option value="">Alle Typen</option>
            {['weapon', 'armor', 'shield', 'gear', 'tool', 'consumable'].map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div className="option-list">
          {list.slice(0, 100).map((it) => (
            <div key={it.id} className="option-row">
              <span className="grow"><strong>{it.name}</strong> <span className="muted small">{it.type}{it.cost ? ` · ${it.cost}` : ''}{it.weapon ? ` · ${it.weapon.damage} ${it.weapon.damageType}` : ''}{it.armor ? ` · AC ${it.armor.base}` : ''}</span></span>
              <SourceTag packId={it.packId} packs={packs} />
              <button className="small" onClick={() => add(it)}>+</button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function SpellsStep({ character }: { character: Character }) {
  const { c, update, options, packs, isEnabled } = useBuilder(character);
  const [q, setQ] = useState('');
  const [showAllClasses, setShowAllClasses] = useState(false);
  const limits = spellLimits(c, packs);
  const slots = spellSlots(c, packs);
  const maxLevel = Math.max(slots.slots.length, slots.pact?.level ?? 0);
  const casterNames = c.classes
    .map((cl) => findEntity('classes', cl.classId, packs) as ClassDef | undefined)
    .filter((d) => d?.spellcasting)
    .map((d) => d!.name.toLowerCase());

  const all = options('spells');
  const list = useMemo(
    () => all
      .filter((s) => s.level <= maxLevel && (showAllClasses || s.classes.some((cl) => casterNames.includes(cl))) && (!q || s.name.toLowerCase().includes(q.toLowerCase())))
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)),
    [all, maxLevel, showAllClasses, casterNames.join(), q],
  );
  const chosen = c.spellIds.map((id) => findEntity('spells', id, packs) as Spell | undefined);
  const nCantrips = chosen.filter((s) => s?.level === 0).length;
  const nSpells = chosen.filter((s) => s && s.level > 0).length;

  if (casterNames.length === 0)
    return <div><h1>Zauber</h1><p className="muted">Deine Klasse wirkt (auf dieser Stufe) keine Zauber. Manche Feats (z. B. Magic Initiate) oder Spezies geben trotzdem Zauber – die kannst du mit „alle Klassen“ hinzufügen.</p>
      <label className="row"><input type="checkbox" checked={showAllClasses} onChange={() => setShowAllClasses(!showAllClasses)} /> Alle Zauber anzeigen</label>
      {showAllClasses && <SpellList list={list} c={c} update={update} limits={{ cantrips: 99, spells: 99 }} counts={{ nCantrips, nSpells }} packs={packs} isEnabled={isEnabled} />}</div>;

  return (
    <div>
      <h1>Zauber</h1>
      <div className="row">
        <span className="badge ed-2014">Zaubertricks: {nCantrips} / {limits.cantrips}</span>
        <span className="badge ed-2024">Zauber: {nSpells} / {limits.spells}</span>
        <span className="muted small">Plätze: {slots.slots.map((n, i) => `${i + 1}.: ${n}`).join(' · ') || '–'}{slots.pact ? ` · Pakt: ${slots.pact.count}× Grad ${slots.pact.level}` : ''}</span>
      </div>
      <div className="searchbar">
        <input type="search" placeholder="Zauber suchen…" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="row small"><input type="checkbox" checked={showAllClasses} onChange={() => setShowAllClasses(!showAllClasses)} /> auch Zauber anderer Klassen</label>
      </div>
      <SpellList list={list} c={c} update={update} limits={limits} counts={{ nCantrips, nSpells }} packs={packs} isEnabled={isEnabled} />
    </div>
  );
}

function SpellList({ list, c, update, limits, counts, packs, isEnabled }: {
  list: Spell[]; c: Character; update: (p: Partial<Character>) => void; limits: { cantrips: number; spells: number };
  counts: { nCantrips: number; nSpells: number }; packs: ReturnType<typeof useBuilder>['packs']; isEnabled: (id: string) => boolean;
}) {
  return (
    <div className="option-list">
      {list.slice(0, 300).map((s) => {
        const on = c.spellIds.includes(s.id);
        const full = s.level === 0 ? counts.nCantrips >= limits.cantrips : counts.nSpells >= limits.spells;
        const label = `${s.name} – ${s.level === 0 ? 'Zaubertrick' : `Grad ${s.level}`}`;
        return (
          <details key={s.id} className={`option-row ${on ? 'selected' : ''}`} style={{ display: 'block' }}>
            <summary className="row">
              <input type="checkbox" checked={on} disabled={!on && full} aria-label={label}
                onClick={(e) => e.stopPropagation()}
                onChange={() => update({ spellIds: on ? c.spellIds.filter((x) => x !== s.id) : [...c.spellIds, s.id] })} />
              <span className="grow"><strong>{s.name}</strong> <span className="muted small">{s.level === 0 ? 'Zaubertrick' : `Grad ${s.level}`} · {s.school}{s.concentration ? ' · K' : ''}{s.ritual ? ' · R' : ''}</span></span>
              <SourceTag packId={s.packId} packs={packs} enabled={isEnabled(s.packId)} />
            </summary>
            <p className="small muted">{s.castingTime} · {s.range} · {s.components} · {s.duration}</p>
            <p className="detail small">{s.description}</p>
            {s.higherLevels && <p className="detail small"><em>Höhere Grade:</em> {s.higherLevels}</p>}
          </details>
        );
      })}
    </div>
  );
}
