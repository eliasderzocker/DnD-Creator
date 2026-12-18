import { useState } from 'react';
import type { Ability, Background, Character, Scores } from '../../model/types';
import { ABILITIES } from '../../model/schema';
import { useBuilder } from './useBuilder';
import { POINT_BUY_BUDGET, STANDARD_ARRAY, fmtMod, mod, pointBuyCost, roll4d6DropLowest } from '../../rules/abilities';
import { totalScores } from '../../rules/derive';
import { findEntity } from '../../packs/query';
import { ABILITY_LABEL, ABILITY_NAME_DE } from './labels';

type Method = Character['abilityMethod'];
const fromArray = (arr: number[]): Scores => Object.fromEntries(ABILITIES.map((a, i) => [a, arr[i] ?? 10])) as Scores;

export function AbilitiesStep({ character }: { character: Character }) {
  const { c, update, packs } = useBuilder(character);
  const [rolled, setRolled] = useState<number[] | null>(null);
  const total = totalScores(c, packs);
  const species = findEntity('species', c.speciesId, packs);
  const bg = findEntity('backgrounds', c.backgroundId, packs) as Background | undefined;

  const setMethod = (m: Method) => {
    const base = m === 'pointbuy' ? fromArray([8, 8, 8, 8, 8, 8]) : m === 'standard' ? fromArray(STANDARD_ARRAY) : c.baseScores;
    update({ abilityMethod: m, baseScores: base });
  };
  const setBase = (a: Ability, v: number) => update({ baseScores: { ...c.baseScores, [a]: v } });
  const setBonus = (a: Ability, v: number) => update({ bonuses: { ...c.bonuses, [a]: v } });

  const pool = c.abilityMethod === 'standard' ? STANDARD_ARRAY : rolled ?? [];
  const spent = pointBuyCost(c.baseScores);

  function assign(a: Ability, v: number) {
    // swap with the ability currently holding that value so each value is used once
    const other = ABILITIES.find((x) => x !== a && c.baseScores[x] === v);
    update({ baseScores: { ...c.baseScores, [a]: v, ...(other ? { [other]: c.baseScores[a] } : {}) } });
  }

  function applyBackgroundBonus(pattern: 'two' | 'three', primary?: Ability, secondary?: Ability) {
    const opts = bg?.abilityOptions ?? [];
    const b = fromArray([0, 0, 0, 0, 0, 0]);
    if (pattern === 'three') opts.forEach((a) => (b[a] = 1));
    else if (primary && secondary) { b[primary] = 2; b[secondary] = 1; }
    update({ bonuses: b });
  }

  return (
    <div>
      <h1>Attribute</h1>
      <div className="row">
        {([['pointbuy', 'Point Buy (27)'], ['standard', 'Standard Array'], ['roll', '4W6 würfeln'], ['manual', 'Manuell']] as [Method, string][]).map(([m, l]) => (
          <button key={m} className={c.abilityMethod === m ? '' : 'ghost'} onClick={() => setMethod(m)}>{l}</button>
        ))}
      </div>
      {c.abilityMethod === 'pointbuy' && <p className={spent > POINT_BUY_BUDGET ? 'error' : 'muted'}>Punkte: {spent} / {POINT_BUY_BUDGET} ausgegeben</p>}
      {c.abilityMethod === 'roll' && (
        <div className="row">
          <button onClick={() => { const r = Array.from({ length: 6 }, () => roll4d6DropLowest()).sort((a, b) => b - a); setRolled(r); update({ baseScores: fromArray(r) }); }}>🎲 Würfeln</button>
          {rolled && <span>Ergebnis: {rolled.join(', ')} – verteile die Werte unten.</span>}
        </div>
      )}

      <table className="card" style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr><th align="left">Attribut</th><th>Basis</th><th>Spezies</th><th>Bonus</th><th>Gesamt</th><th>Mod</th></tr></thead>
        <tbody>
          {ABILITIES.map((a) => {
            const base = c.baseScores[a];
            const canUp = base < 15 && pointBuyCost({ ...c.baseScores, [a]: base + 1 }) <= POINT_BUY_BUDGET;
            return (
              <tr key={a}>
                <td>{ABILITY_NAME_DE[a]} <span className="muted small">{ABILITY_LABEL[a]}</span></td>
                <td align="center">
                  {c.abilityMethod === 'pointbuy' && (
                    <span className="row" style={{ justifyContent: 'center' }}>
                      <button className="ghost small" aria-label={`${ABILITY_LABEL[a]} verringern`} disabled={base <= 8} onClick={() => setBase(a, base - 1)}>−</button>
                      <strong style={{ width: 24, textAlign: 'center' }}>{base}</strong>
                      <button className="ghost small" aria-label={`${ABILITY_LABEL[a]} erhöhen`} disabled={!canUp} onClick={() => setBase(a, base + 1)}>+</button>
                    </span>
                  )}
                  {(c.abilityMethod === 'standard' || (c.abilityMethod === 'roll' && rolled)) && (
                    <select value={base} onChange={(e) => assign(a, Number(e.target.value))} aria-label={`${ABILITY_LABEL[a]} Wert`}>
                      {[...new Set(pool)].map((v) => <option key={v} value={v}>{v}</option>)}
                      {!pool.includes(base) && <option value={base}>{base}</option>}
                    </select>
                  )}
                  {(c.abilityMethod === 'manual' || (c.abilityMethod === 'roll' && !rolled)) && (
                    <input type="number" min={1} max={30} value={base} onChange={(e) => setBase(a, Number(e.target.value))} style={{ width: 64 }} aria-label={`${ABILITY_LABEL[a]} Wert`} />
                  )}
                </td>
                <td align="center">{species?.abilityBonuses[a] ? `+${species.abilityBonuses[a]}` : '–'}</td>
                <td align="center"><input type="number" min={-5} max={10} value={c.bonuses[a]} onChange={(e) => setBonus(a, Number(e.target.value))} style={{ width: 56 }} aria-label={`${ABILITY_LABEL[a]} Bonus`} /></td>
                <td align="center"><strong>{total[a]}</strong></td>
                <td align="center">{fmtMod(mod(total[a]))}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {c.edition === '2024' && (
        <section className="card">
          <h2>Attributsboni aus dem Hintergrund (5.5e)</h2>
          {bg?.abilityOptions.length ? <BackgroundBonus options={bg.abilityOptions} apply={applyBackgroundBonus} /> : <p className="muted">Wähle zuerst einen Hintergrund – er bestimmt, welche drei Attribute +2/+1 oder +1/+1/+1 erhalten.</p>}
        </section>
      )}
      <p className="muted small">„Bonus“ nutzt du für alles Weitere: Attributserhöhungen (ASI) ab Stufe 4, Feats, Spezies mit freier Wahl (z. B. Half-Elf: +1 auf zwei Attribute nach Wahl) oder Homebrew.</p>
    </div>
  );
}

function BackgroundBonus({ options, apply }: { options: Ability[]; apply: (p: 'two' | 'three', a?: Ability, b?: Ability) => void }) {
  const [p, setP] = useState<Ability>(options[0]);
  const [s, setS] = useState<Ability>(options[1] ?? options[0]);
  return (
    <div>
      <p>Mögliche Attribute: {options.map((o) => ABILITY_NAME_DE[o]).join(', ')}</p>
      <div className="row">
        <select value={p} onChange={(e) => setP(e.target.value as Ability)} aria-label="+2 auf">{options.map((o) => <option key={o} value={o}>+2 {ABILITY_NAME_DE[o]}</option>)}</select>
        <select value={s} onChange={(e) => setS(e.target.value as Ability)} aria-label="+1 auf">{options.filter((o) => o !== p).map((o) => <option key={o} value={o}>+1 {ABILITY_NAME_DE[o]}</option>)}</select>
        <button onClick={() => apply('two', p, s === p ? options.find((o) => o !== p) : s)}>+2/+1 übernehmen</button>
        <button className="ghost" onClick={() => apply('three')}>+1/+1/+1 übernehmen</button>
      </div>
    </div>
  );
}
