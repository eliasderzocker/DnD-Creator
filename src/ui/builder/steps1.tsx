import { useState } from 'react';
import { generateName, generateConcept } from '../../rules/generators';
import type { Character, ClassDef, Skill, Species, Subclass } from '../../model/types';
import { useBuilder, useUi } from './useBuilder';
import { OptionPicker } from './OptionPicker';
import { Field, EditionBadge } from '../components';
import { findEntity } from '../../packs/query';
import { SKILL_LABEL, ABILITY_LABEL } from './labels';

const ALIGNMENTS = ['Rechtschaffen Gut', 'Neutral Gut', 'Chaotisch Gut', 'Rechtschaffen Neutral', 'Neutral', 'Chaotisch Neutral', 'Rechtschaffen Böse', 'Neutral Böse', 'Chaotisch Böse'];

export function BasicsStep({ character }: { character: Character }) {
  const { c, update, packs } = useBuilder(character);
  const { showAllEditions, toggle } = useUi();
  const [concept, setConcept] = useState('');
  return (
    <div>
      <h1>Grundlagen</h1>
      <Field label="Name">
        <div className="row">
          <input value={c.name} onChange={(e) => update({ name: e.target.value })} style={{ flex: 1 }} />
          <button className="ghost" onClick={() => update({ name: generateName(findEntity('species', c.speciesId, packs)?.name) })}>🎲 Name</button>
        </div>
      </Field>
      <div className="row">
        <button className="ghost small" onClick={() => setConcept(generateConcept())}>🎲 Charakter-Idee würfeln</button>
        {concept && <span><em>{concept}</em> <button className="ghost small" onClick={() => update({ story: { ...c.story, freeText: (c.story.freeText ? c.story.freeText + '\n' : '') + 'Konzept: ' + concept } })}>übernehmen</button></span>}
      </div>
      <Field label="Gesinnung">
        <select value={c.alignment} onChange={(e) => update({ alignment: e.target.value })}>
          <option value="">– noch offen –</option>
          {ALIGNMENTS.map((a) => <option key={a}>{a}</option>)}
        </select>
      </Field>
      <Field label="Regel-Edition" hint="Bestimmt Berechnungen (z. B. Zauberplätze von Halbzauberern) und welche Pakete standardmässig angeboten werden.">
        <div className="row">
          {(['2014', '2024'] as const).map((ed) => (
            <label key={ed} className="row">
              <input type="radio" checked={c.edition === ed} onChange={() => update({ edition: ed })} />
              <EditionBadge edition={ed} /> {ed === '2014' ? '5e (PHB 2014 / SRD 5.1)' : '5.5e (PHB 2024 / SRD 5.2)'}
            </label>
          ))}
        </div>
      </Field>
      <label className="row">
        <input type="checkbox" checked={showAllEditions} onChange={toggle} />
        Optionen aus beiden Editionen anzeigen (z. B. 5e-Drittanbieter für einen 5.5e-Charakter)
      </label>
      <div className="banner info">
        <p><strong>Tipp:</strong> Fang mit einer groben Idee an – „ein müder Söldner, der Buße tut“ oder „eine neugierige Gnomin, die alles aufschreibt“. In der <a href={`#/char/${c.id}/story`}>Geschichte</a> vertiefst du das später mit Leitfragen.</p>
      </div>
    </div>
  );
}

export function SpeciesStep({ character }: { character: Character }) {
  const { c, update, options, packs, isEnabled } = useBuilder(character);
  return (
    <div>
      <h1>Spezies</h1>
      <OptionPicker<Species>
        items={options('species')}
        selectedId={c.speciesId}
        onSelect={(s) => update({ speciesId: s.id })}
        packs={packs}
        isEnabled={isEnabled}
        summary={(s) => [s.size, `${s.speed} ft`, s.darkvision ? `Dunkelsicht ${s.darkvision} ft` : '', Object.entries(s.abilityBonuses).map(([k, v]) => `${ABILITY_LABEL[k as keyof typeof ABILITY_LABEL]} +${v}`).join(', ')].filter(Boolean).join(' · ')}
        detail={(s) => (
          <div>
            {s.traits.map((t) => <p key={t.name}><strong>{t.name}.</strong> <span className="detail">{t.description}</span></p>)}
          </div>
        )}
      />
    </div>
  );
}

function subclassesFor(cls: ClassDef, subs: Subclass[]) {
  const slug = cls.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return subs.filter((s) => s.classId === cls.id || s.classId.endsWith('_' + slug));
}

export function ClassStep({ character }: { character: Character }) {
  const { c, update, options, packs, isEnabled } = useBuilder(character);
  const main = c.classes[0];
  const mainDef = findEntity('classes', main?.classId, packs) as ClassDef | undefined;
  const allSubs = options('subclasses');

  const setLevel = (idx: number, level: number) =>
    update({ classes: c.classes.map((x, i) => (i === idx ? { ...x, level: Math.max(1, Math.min(20, level)) } : x)) });
  const total = c.classes.reduce((s, x) => s + x.level, 0);

  const skillCount = mainDef?.skillChoices.count ?? 0;
  const classSkills = c.skillProficiencies;
  const toggleSkill = (s: Skill) =>
    update({ skillProficiencies: classSkills.includes(s) ? classSkills.filter((x) => x !== s) : [...classSkills, s] });

  return (
    <div>
      <h1>Klasse</h1>
      <OptionPicker<ClassDef>
        items={options('classes')}
        selectedId={main?.classId}
        onSelect={(cl) => update({ classes: [{ classId: cl.id, level: main?.level ?? 1 }, ...c.classes.slice(1)], skillProficiencies: main?.classId === cl.id ? c.skillProficiencies : [] })}
        packs={packs}
        isEnabled={isEnabled}
        summary={(cl) => `W${cl.hitDie} · Rettungswürfe ${cl.savingThrows.map((a) => ABILITY_LABEL[a]).join('/')}${cl.spellcasting ? ` · Zauber (${ABILITY_LABEL[cl.spellcasting.ability]})` : ''}`}
        detail={(cl) => (
          <div className="small">
            <p><strong>Rüstung:</strong> {cl.armorProficiencies.join(', ') || '–'} · <strong>Waffen:</strong> {cl.weaponProficiencies.join(', ')}</p>
            <details><summary>Klassenmerkmale (Stufe 1–20)</summary>
              {cl.features.map((f) => <p key={f.name + f.level}><strong>Stufe {f.level} – {f.name}.</strong> <span className="detail">{f.description.slice(0, 600)}{f.description.length > 600 ? '…' : ''}</span></p>)}
            </details>
          </div>
        )}
      />

      {c.classes.length > 0 && (
        <section className="card">
          <h2>Stufen {total > 20 && <span className="error small">(max. 20 Gesamtstufen)</span>}</h2>
          {c.classes.map((cl, idx) => {
            const def = findEntity('classes', cl.classId, packs) as ClassDef | undefined;
            const subs = def ? subclassesFor(def, allSubs) : [];
            return (
              <div key={idx} className="row">
                <strong style={{ minWidth: 120 }}>{def?.name ?? cl.classId}</strong>
                <label>Stufe <input type="number" min={1} max={20} value={cl.level} onChange={(e) => setLevel(idx, Number(e.target.value))} style={{ width: 64 }} aria-label={`Stufe ${def?.name}`} /></label>
                {def && cl.level >= def.subclassLevel ? (
                  <select value={cl.subclassId ?? ''} onChange={(e) => update({ classes: c.classes.map((x, i) => (i === idx ? { ...x, subclassId: e.target.value || undefined } : x)) })} aria-label={`Unterklasse ${def.name}`}>
                    <option value="">– Unterklasse wählen –</option>
                    {subs.map((s) => <option key={s.id} value={s.id}>{s.name} ({packs.find((p) => p.id === s.packId)?.name})</option>)}
                  </select>
                ) : def ? <span className="muted small">Unterklasse ab Stufe {def.subclassLevel}</span> : null}
                {idx > 0 && <button className="ghost small" onClick={() => update({ classes: c.classes.filter((_, i) => i !== idx) })}>Entfernen</button>}
              </div>
            );
          })}
          <div className="row">
            <select value="" onChange={(e) => e.target.value && update({ classes: [...c.classes, { classId: e.target.value, level: 1 }] })} aria-label="Multiclass hinzufügen">
              <option value="">+ Multiclass hinzufügen…</option>
              {options('classes').filter((x) => !c.classes.some((y) => y.classId === x.id)).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </div>
          <SubclassFeatures character={c} />
        </section>
      )}

      {mainDef && (
        <fieldset className="card" aria-label="Fertigkeiten">
          <legend><h2>Fertigkeiten der Klasse ({classSkills.filter((s) => mainDef.skillChoices.from.includes(s)).length} / {skillCount})</h2></legend>
          <div className="option-grid">
            {mainDef.skillChoices.from.map((s) => {
              const on = classSkills.includes(s);
              const chosen = classSkills.filter((x) => mainDef.skillChoices.from.includes(x)).length;
              return (
                <label key={s} className="row">
                  <input type="checkbox" checked={on} disabled={!on && chosen >= skillCount} onChange={() => toggleSkill(s)} aria-label={SKILL_LABEL[s]} />
                  {SKILL_LABEL[s]}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
    </div>
  );
}

function SubclassFeatures({ character }: { character: Character }) {
  const { packs } = useBuilder(character);
  const rows = character.classes.flatMap((cl) => {
    const def = findEntity('classes', cl.classId, packs) as ClassDef | undefined;
    const sub = findEntity('subclasses', cl.subclassId, packs) as Subclass | undefined;
    return [...(def?.features ?? []), ...(sub?.features ?? [])].filter((f) => f.level <= cl.level).map((f) => ({ ...f, cls: sub && sub.features.includes(f) ? sub.name : def?.name }));
  });
  if (!rows.length) return null;
  return (
    <details>
      <summary>Deine Merkmale bis zur aktuellen Stufe ({rows.length})</summary>
      {rows.sort((a, b) => a.level - b.level).map((f, i) => (
        <p key={i} className="small"><strong>{f.cls} {f.level}: {f.name}.</strong> <span className="detail">{f.description}</span></p>
      ))}
    </details>
  );
}
