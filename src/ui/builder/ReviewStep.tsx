import type { Character } from '../../model/types';
import { useBuilder } from './useBuilder';
import { buildHints } from '../../rules/hints';
import { downloadText, exportCharacterText, safeFileName } from '../../export/file';
import { toFoundryActor } from '../../export/foundry';

export function ReviewStep({ character }: { character: Character }) {
  const { c, packs } = useBuilder(character);
  const hints = buildHints(c, packs);
  const warns = hints.filter((h) => h.level === 'warn');
  const infos = hints.filter((h) => h.level === 'info');
  return (
    <div>
      <h1>Übersicht & Export</h1>
      <section className="card">
        <h2>Build-Check</h2>
        {hints.length === 0 && <p className="ok">Alles sieht stimmig aus. ✓</p>}
        {warns.length > 0 && <ul className="hints">{warns.map((h) => <li key={h.text} className="error">⚠ {h.text}</li>)}</ul>}
        {infos.length > 0 && <ul className="hints">{infos.map((h) => <li key={h.text}>ℹ {h.text}</li>)}</ul>}
      </section>
      <section className="card">
        <h2>Export</h2>
        <div className="row">
          <a className="button" href={`#/char/${c.id}/sheet`}>📜 Charakterbogen (Drucken / PDF)</a>
          <button onClick={() => downloadText(`${safeFileName(c.name)}.foundry.json`, JSON.stringify(toFoundryActor(c, packs), null, 2))}>⬇ Foundry VTT (dnd5e)</button>
          <button className="ghost" onClick={() => downloadText(`${safeFileName(c.name)}.dndc.json`, exportCharacterText(c))}>⬇ DnD-Creator-Datei (Backup)</button>
        </div>
        <details className="small">
          <summary>So importierst du in Foundry VTT / The Forge</summary>
          <ol>
            <li><strong>Mit Modul (empfohlen):</strong> Installiere das Modul „DnD-Creator Importer“ (siehe README – Manifest-URL in Foundry unter „Add-on Modules → Install Module“ einfügen, auf The Forge über „My Foundry → Import Module/Manifest URL“). Aktiviere es in deiner Welt. Im Actors-Tab erscheint der Button „Import DnD-Creator“ – Datei wählen, fertig. Das Modul verknüpft Zauber und Gegenstände nach Möglichkeit mit deinen Compendien.</li>
            <li><strong>Ohne Modul:</strong> Im Actors-Tab einen neuen Charakter (Typ „character“) anlegen, Rechtsklick → „Import Data“ → die .foundry.json wählen.</li>
          </ol>
        </details>
      </section>
    </div>
  );
}
