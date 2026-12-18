import { useState } from 'react';
import type { Character, Story } from '../../model/types';
import { useBuilder } from '../builder/useBuilder';
import { useSettings } from '../../store/settings';
import { askClaude } from '../../ai/claude';
import { characterSummary, workshopFollowUpPrompt, workshopSystem, STORY_LABELS } from '../../ai/prompts';
import { Markdownish } from '../components';
import { STORY_GUIDE, randomIdea } from './guide';

export function StoryWorkshop({ character }: { character: Character }) {
  const { c, update, packs } = useBuilder(character);
  const { apiKey, model } = useSettings();
  const [ai, setAi] = useState<{ loading: boolean; text: string; error: string }>({ loading: false, text: '', error: '' });
  const [focus, setFocus] = useState('');
  const set = (k: keyof Story, v: string) => update({ story: { ...c.story, [k]: v } });
  const filled = Object.values(c.story).filter((v) => v.trim()).length;

  async function followUp() {
    setAi({ loading: true, text: '', error: '' });
    try {
      const text = await askClaude({ apiKey, model, system: workshopSystem, messages: [{ role: 'user', content: workshopFollowUpPrompt(characterSummary(c, packs), focus) }] });
      setAi({ loading: false, text, error: '' });
    } catch (e) {
      setAi({ loading: false, text: '', error: (e as Error).message });
    }
  }

  return (
    <div>
      <h1>Geschichte & Persönlichkeit</h1>
      <p className="muted">Beantworte die Leitfragen in eigenen Worten – Stichpunkte reichen. Ziel ist nicht ein Roman, sondern ein Charakter, den du am Tisch sicher spielen kannst. ({filled} / {STORY_GUIDE.length} Bereiche ausgefüllt)</p>

      <section className="card">
        <h2>KI-Begleiter</h2>
        {!apiKey && <p className="muted">Für KI-Rückfragen hinterlege einen API-Schlüssel unter <a href="#/settings">Einstellungen</a>. Die Leitfragen funktionieren auch ohne.</p>}
        <div className="row">
          <select value={focus} onChange={(e) => setFocus(e.target.value)} aria-label="Fokus">
            <option value="">Ganze Geschichte</option>
            {STORY_GUIDE.map((g) => <option key={g.key} value={STORY_LABELS[g.key]}>{STORY_LABELS[g.key]}</option>)}
          </select>
          <button disabled={!apiKey || ai.loading} onClick={followUp}>{ai.loading ? 'Denke nach…' : 'KI-Rückfragen stellen'}</button>
        </div>
        {ai.error && <p className="error">{ai.error}</p>}
        {ai.text && (
          <div className="banner info">
            <Markdownish text={ai.text} />
            <button className="ghost small" onClick={() => update({ notes: `${c.notes}\n\n--- KI-Rückfragen ---\n${ai.text}`.trim() })}>In Notizen übernehmen</button>
          </div>
        )}
      </section>

      {STORY_GUIDE.map((g) => (
        <section key={g.key} className="card">
          <label className="field">
            <span className="field-label" style={{ fontSize: '1.05rem' }}>{STORY_LABELS[g.key]}</span>
            <span className="hint">{g.intro}</span>
            <ul className="small muted">{g.questions.map((q) => <li key={q}>{q}</li>)}</ul>
            <textarea value={c.story[g.key]} onChange={(e) => set(g.key, e.target.value)} placeholder={g.placeholder} />
          </label>
          <button className="ghost small" onClick={() => set(g.key, (c.story[g.key] ? c.story[g.key] + '\n' : '') + '💡 ' + randomIdea(g.key))}>💡 Zufallsidee</button>
        </section>
      ))}

      <section className="card">
        <label className="field">
          <span className="field-label">Notizen</span>
          <textarea value={c.notes} onChange={(e) => update({ notes: e.target.value })} style={{ minHeight: 140 }} />
        </label>
      </section>
    </div>
  );
}
