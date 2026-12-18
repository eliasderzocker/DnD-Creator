import { useState } from 'react';
import { useSettings, DEFAULT_MODEL } from '../../store/settings';
import { Field } from '../components';
import { askClaude } from '../../ai/claude';

export function SettingsPage() {
  const { apiKey, setApiKey, model, setModel } = useSettings();
  const [status, setStatus] = useState('');
  async function test() {
    setStatus('Teste…');
    try {
      const r = await askClaude({ apiKey, model, system: 'Antworte mit genau einem Wort.', messages: [{ role: 'user', content: 'Sag Hallo.' }], maxTokens: 20 });
      setStatus('✓ Verbindung ok: ' + r);
    } catch (e) {
      setStatus('✗ ' + (e as Error).message);
    }
  }
  return (
    <div className="page narrow">
      <h1>Einstellungen</h1>
      <section className="card">
        <h2>KI-Begleiter (Claude)</h2>
        <p className="muted">
          Für KI-Rückfragen zur Hintergrundgeschichte und das In-Character-Interview brauchst du einen eigenen API-Schlüssel von console.anthropic.com.
          Der Schlüssel wird nur lokal in diesem Browser gespeichert und direkt an die Anthropic-API gesendet. Ohne Schlüssel funktioniert alles andere normal.
        </p>
        <Field label="API-Schlüssel">
          <input type="password" value={apiKey} placeholder="sk-ant-…" onChange={(e) => setApiKey(e.target.value.trim())} autoComplete="off" />
        </Field>
        <Field label="Modell" hint={`Standard: ${DEFAULT_MODEL}`}>
          <input value={model} onChange={(e) => setModel(e.target.value.trim() || DEFAULT_MODEL)} />
        </Field>
        <div className="row">
          <button onClick={test} disabled={!apiKey}>Verbindung testen</button>
          {apiKey && <button className="ghost danger" onClick={() => setApiKey('')}>Schlüssel löschen</button>}
        </div>
        {status && <p>{status}</p>}
      </section>
      <section className="card">
        <h2>Daten</h2>
        <p className="muted">Alle Charaktere und importierten Pakete liegen im lokalen Speicher deines Browsers. Speichere wichtige Charaktere zusätzlich als Datei (Übersicht → „Speichern als Datei").</p>
      </section>
    </div>
  );
}
