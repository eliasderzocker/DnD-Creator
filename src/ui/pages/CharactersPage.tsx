import { useCharacters } from '../../store/characters';
import { useSettings, allPacks } from '../../store/settings';
import { findEntity } from '../../packs/query';
import { go } from '../router';
import { EditionBadge } from '../components';
import { downloadText, exportCharacterText, parseCharacterFile, safeFileName } from '../../export/file';
import { useState } from 'react';
import type { Edition } from '../../model/types';

export function CharactersPage() {
  const { characters, create, remove, add } = useCharacters();
  const packs = allPacks(useSettings());
  const [err, setErr] = useState('');

  const start = (ed: Edition) => go(`char/${create(ed)}/basics`);

  async function onImport(f: File | undefined) {
    if (!f) return;
    try {
      const c = parseCharacterFile(await f.text());
      add(c);
      setErr('');
    } catch (e) {
      setErr('Datei konnte nicht gelesen werden: ' + (e as Error).message.slice(0, 200));
    }
  }

  return (
    <div className="page">
      <h1>Deine Charaktere</h1>
      <div className="row">
        <button onClick={() => start('2024')}>+ Neuer Charakter (5.5e / 2024)</button>
        <button onClick={() => start('2014')}>+ Neuer Charakter (5e / 2014)</button>
        <label className="button ghost">
          Charakter-Datei laden…
          <input type="file" accept=".json" hidden onChange={(e) => { onImport(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
      </div>
      {err && <p className="error">{err}</p>}
      {characters.length === 0 && (
        <div className="card empty">
          <p>Noch keine Charaktere. Starte oben einen neuen – der Builder führt dich Schritt für Schritt durch Spezies, Klasse, Attribute, Hintergrund, Ausrüstung, Zauber und deine Geschichte.</p>
        </div>
      )}
      <div className="char-grid">
        {characters.map((c) => {
          const sp = findEntity('species', c.speciesId, packs);
          const cls = c.classes.map((x) => `${findEntity('classes', x.classId, packs)?.name ?? '?'} ${x.level}`).join(' / ');
          return (
            <div key={c.id} className="card char">
              <h3><a href={`#/char/${c.id}/basics`}>{c.name || 'Unbenannt'}</a> <EditionBadge edition={c.edition} /></h3>
              <p className="muted">{[sp?.name, cls].filter(Boolean).join(' · ') || 'Noch nicht ausgebaut'}</p>
              <div className="row small">
                <a href={`#/char/${c.id}/basics`}>Bearbeiten</a>
                <a href={`#/char/${c.id}/sheet`}>Bogen</a>
                <button className="ghost small" onClick={() => downloadText(`${safeFileName(c.name)}.dndc.json`, exportCharacterText(c))}>Speichern als Datei</button>
                <button className="ghost small danger" onClick={() => confirm(`"${c.name}" löschen?`) && remove(c.id)}>Löschen</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
