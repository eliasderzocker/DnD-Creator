import { useState } from 'react';
import type { Character } from '../../model/types';
import { useBuilder } from '../builder/useBuilder';
import { useSettings } from '../../store/settings';
import { askClaude, type ChatMessage } from '../../ai/claude';
import { SCENES, characterSummary, evaluationPrompt, interviewSystem, workshopSystem, type Scene } from '../../ai/prompts';
import { Markdownish } from '../components';

export function Interview({ character }: { character: Character }) {
  const { c, update, packs } = useBuilder(character);
  const { apiKey, model } = useSettings();
  const [scene, setScene] = useState<Scene | null>(null);
  const [custom, setCustom] = useState('');
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [evaluation, setEvaluation] = useState('');
  const summary = characterSummary(c, packs);

  async function call(sc: Scene, history: ChatMessage[]) {
    setBusy(true);
    setError('');
    try {
      const reply = await askClaude({
        apiKey, model, effort: 'low', maxTokens: 1500, system: interviewSystem(summary, sc),
        messages: history.length ? history : [{ role: 'user', content: '(Beginne die Szene.)' }],
      });
      setMsgs([...history, { role: 'assistant', content: reply }]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function start(sc: Scene) {
    setScene(sc);
    setMsgs([]);
    setEvaluation('');
    call(sc, []);
  }

  async function send() {
    if (!input.trim() || !scene) return;
    // The API needs the conversation to start with a user turn.
    const base: ChatMessage[] = msgs.length && msgs[0].role === 'assistant' ? [{ role: 'user', content: '(Beginne die Szene.)' }, ...msgs] : msgs;
    const next: ChatMessage[] = [...base, { role: 'user', content: input.trim() }];
    setInput('');
    setMsgs(next);
    await call(scene, next);
  }

  async function evaluate() {
    setBusy(true);
    try {
      const shown = msgs.filter((m) => m.content !== '(Beginne die Szene.)');
      setEvaluation(await askClaude({ apiKey, model, system: workshopSystem, messages: [{ role: 'user', content: evaluationPrompt(summary, shown) }] }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const visible = msgs.filter((m) => m.content !== '(Beginne die Szene.)');

  return (
    <div>
      <h1>In-Character-Training</h1>
      <p className="muted">Spiele kurze Szenen mit einem KI-Spielleiter. Antworte so, wie dein Charakter sprechen und handeln würde – danach bekommst du Feedback, wie konsistent du ihn verkörpert hast. Mit „OOC:“ kannst du ausserhalb der Rolle Fragen stellen.</p>
      {!apiKey && <div className="banner warn">Für diese Funktion brauchst du einen API-Schlüssel unter <a href="#/settings">Einstellungen</a>.</div>}

      {!scene && (
        <div className="option-grid">
          {SCENES.map((s) => (
            <div key={s.id} className="card">
              <h3>{s.title}</h3>
              <p className="small muted">{s.setup}</p>
              <button disabled={!apiKey} onClick={() => start(s)}>Szene starten</button>
            </div>
          ))}
          <div className="card">
            <h3>Eigene Szene</h3>
            <textarea value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Beschreibe kurz eine Situation…" aria-label="Eigene Szene" />
            <button disabled={!apiKey || !custom.trim()} onClick={() => start({ id: 'custom', title: 'Eigene Szene', setup: custom, npc: 'die passende Figur der Szene' })}>Szene starten</button>
          </div>
        </div>
      )}

      {scene && (
        <section className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2>{scene.title}</h2>
            <button className="ghost small" onClick={() => { setScene(null); setMsgs([]); setEvaluation(''); }}>Andere Szene</button>
          </div>
          <div className="chat">
            {visible.map((m, i) => <div key={i} className={`msg ${m.role}`}>{m.content}</div>)}
            {busy && <div className="msg assistant muted">…</div>}
          </div>
          {error && <p className="error">{error}</p>}
          <label className="field">
            <span className="field-label">Deine Antwort (in der Rolle)</span>
            <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(); }} />
          </label>
          <div className="row">
            <button disabled={busy || !input.trim()} onClick={send}>Senden</button>
            <button className="ghost" disabled={busy || visible.filter((m) => m.role === 'user').length === 0} onClick={evaluate}>Bewertung anfordern</button>
            <span className="muted small">Strg+Enter zum Senden</span>
          </div>
          {evaluation && (
            <div className="banner info">
              <Markdownish text={evaluation} />
              <button className="ghost small" onClick={() => update({ notes: `${c.notes}\n\n--- Feedback: ${scene.title} ---\n${evaluation}`.trim() })}>In Notizen übernehmen</button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
