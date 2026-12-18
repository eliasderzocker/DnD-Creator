import { useState } from 'react';
import { useSettings, allPacks, enabledPacks } from '../../store/settings';
import { editionConflicts, importPack, loadBundledPacks } from '../../packs/registry';
import { convert5etools, looksLike5etools } from '../../packs/convert5etools';
import { downloadText } from '../../export/file';
import type { Pack, PackCategory } from '../../model/types';
import { EditionBadge } from '../components';
import { TEMPLATE_PACK } from '../../packs/template';

export const CATEGORY_LABEL: Record<PackCategory, { title: string; text: string }> = {
  core: { title: 'Core Rules', text: 'Offene Grundregeln (System Reference Document) für 5e (2014) und 5.5e (2024).' },
  expanded: { title: 'Expanded Rules', text: 'Ergänzungsbücher jenseits der Core-Regeln – z. B. als eigene Pakete importiert.' },
  legacy: { title: 'Legacy / Noncore', text: 'Ältere Quellen, die mit den Core-Regeln kollidieren können.' },
  thirdparty: { title: 'Drittanbieter (Open License)', text: 'Offen lizenzierte Bücher anderer Verlage (Kobold Press, EN Publishing, Green Ronin …).' },
  homebrew: { title: 'Homebrew', text: 'Von Spielern erstellte Inhalte – eigene Pakete, 5etools-Homebrew-Dateien, Community-Sammlungen.' },
};

const count = (p: Pack) =>
  [
    ['Spezies', p.species.length], ['Klassen', p.classes.length], ['Unterklassen', p.subclasses.length],
    ['Hintergründe', p.backgrounds.length], ['Feats', p.feats.length], ['Zauber', p.spells.length], ['Gegenstände', p.items.length],
  ].filter(([, n]) => (n as number) > 0).map(([l, n]) => `${n} ${l}`).join(' · ');

export function SourcesPage() {
  const settings = useSettings();
  const packs = allPacks(settings);
  const conflicts = editionConflicts(enabledPacks(settings));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [importCategory, setImportCategory] = useState<PackCategory>('homebrew');
  const bundledIds = loadBundledPacks().map((p) => p.id);

  async function onFile(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    let text = await file.text();
    try {
      const json = JSON.parse(text);
      if (looksLike5etools(json)) text = JSON.stringify(convert5etools(json, importCategory));
      else if (json && typeof json === 'object' && !json.category) text = JSON.stringify({ ...json, category: importCategory });
    } catch {
      /* importPack reports invalid JSON */
    }
    const r = importPack(text, bundledIds);
    if (!r.ok) return setMsg({ ok: false, text: r.error });
    const old = settings.importedPacks.find((p) => p.id === r.pack.id);
    if (old && !confirm(`Es gibt bereits ein importiertes Paket mit der ID "${r.pack.id}" („${old.name}“). Ersetzen? Charaktere, die Inhalte daraus nutzen, verlieren diese evtl.`)) {
      return setMsg({ ok: false, text: `Import abgebrochen – ändere die "id" im Paket, um beide zu behalten.` });
    }
    const err = settings.addPack(r.pack);
    if (err) setMsg({ ok: false, text: err });
    else setMsg({ ok: true, text: `"${r.pack.name}" importiert: ${count(r.pack) || 'keine Inhalte'}` });
  }

  const cats = Object.keys(CATEGORY_LABEL) as PackCategory[];
  return (
    <div className="page">
      <h1>Quellen</h1>
      <p className="muted">Wähle, welche Regelwerke im Builder zur Auswahl stehen. Bereits gewählte Optionen eines Charakters bleiben erhalten, auch wenn du ein Paket deaktivierst.</p>
      {conflicts.length > 0 && (
        <div role="alert" className="banner warn">{conflicts.map((c) => <p key={c}>{c}</p>)}</div>
      )}

      <section className="card import">
        <h2>Paket importieren</h2>
        <p className="muted">
          Unterstützt: DnD-Creator-Pakete (JSON) und Homebrew-Dateien im 5etools-Format (z. B. aus der Community-Homebrew-Sammlung).
          Importiere nur Inhalte, die du besitzt oder die frei geteilt werden dürfen.
        </p>
        <div className="row">
          <label>
            Kategorie{' '}
            <select value={importCategory} onChange={(e) => setImportCategory(e.target.value as PackCategory)}>
              {cats.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c].title}</option>)}
            </select>
          </label>
          <label className="button">
            Paket importieren…
            <input type="file" accept=".json,application/json" hidden onChange={(e) => { onFile(e.target.files); e.target.value = ''; }} />
          </label>
          <button className="ghost" onClick={() => downloadText('paket-vorlage.json', JSON.stringify(TEMPLATE_PACK, null, 2))}>Vorlage herunterladen</button>
        </div>
        {msg && <p className={msg.ok ? 'ok' : 'error'}>{msg.text}</p>}
      </section>

      {cats.map((cat) => {
        const list = packs.filter((p) => p.category === cat);
        return (
          <section key={cat}>
            <h2>{CATEGORY_LABEL[cat].title}</h2>
            <p className="muted">{CATEGORY_LABEL[cat].text}</p>
            {list.length === 0 && <p className="muted small">Noch keine Pakete in dieser Kategorie.</p>}
            <div className="pack-grid">
              {list.map((p) => {
                const on = settings.enabledPackIds.includes(p.id);
                return (
                  <div key={p.id} className={`card pack ${on ? 'on' : ''}`}>
                    <label className="pack-head">
                      <input type="checkbox" checked={on} onChange={() => settings.togglePack(p.id)} aria-label={p.name} />
                      <strong>{p.name}</strong>
                      <EditionBadge edition={p.edition} />
                    </label>
                    <p className="small">{count(p)}</p>
                    <details className="small muted">
                      <summary>{p.license}</summary>
                      <p>{p.attribution}</p>
                    </details>
                    {!bundledIds.includes(p.id) && (
                      <button className="ghost small" onClick={() => confirm(`Paket "${p.name}" entfernen?`) && settings.removePack(p.id)}>Entfernen</button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
