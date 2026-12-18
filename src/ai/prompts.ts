import type { Character, Pack, Story, ClassDef, Background, Species, Subclass } from '../model/types';
import { findEntity } from '../packs/query';
import { deriveStats } from '../rules/derive';
import type { ChatMessage } from './claude';

export const STORY_LABELS: Record<keyof Story, string> = {
  origin: 'Herkunft', family: 'Familie & Bezugspersonen', turningPoint: 'Wendepunkt', bonds: 'Bindungen',
  ideals: 'Ideale', flaws: 'Makel', secret: 'Geheimnis', goals: 'Ziele', fears: 'Ängste',
  voiceNotes: 'Stimme & Auftreten', appearance: 'Aussehen', freeText: 'Freie Geschichte',
};

export function characterSummary(c: Character, packs: Pack[]): string {
  const sp = findEntity('species', c.speciesId, packs) as Species | undefined;
  const bg = findEntity('backgrounds', c.backgroundId, packs) as Background | undefined;
  const cls = c.classes
    .map((x) => {
      const d = findEntity('classes', x.classId, packs) as ClassDef | undefined;
      const s = findEntity('subclasses', x.subclassId, packs) as Subclass | undefined;
      return `${d?.name ?? x.classId} ${x.level}${s ? ` (${s.name})` : ''}`;
    })
    .join(' / ');
  const d = deriveStats(c, packs);
  const story = (Object.keys(STORY_LABELS) as (keyof Story)[])
    .filter((k) => c.story[k]?.trim())
    .map((k) => `- ${STORY_LABELS[k]}: ${c.story[k].trim()}`)
    .join('\n');
  return [
    `Name: ${c.name}`,
    `Regeln: D&D ${c.edition === '2014' ? '5e (2014)' : '5.5e (2024)'}`,
    sp && `Spezies: ${sp.name}`,
    cls && `Klasse: ${cls}`,
    bg && `Hintergrund: ${bg.name}`,
    c.alignment && `Gesinnung: ${c.alignment}`,
    `Attribute: ${Object.entries(d.scores).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(', ')}`,
    story ? `Geschichte:\n${story}` : 'Geschichte: noch nicht ausgearbeitet.',
  ]
    .filter(Boolean)
    .join('\n');
}

export const workshopSystem = `Du bist ein erfahrener Spielleiter und Schreibcoach für Dungeons & Dragons.
Du hilfst einer Spielerin oder einem Spieler, die Hintergrundgeschichte ihres Charakters zu vertiefen, damit sie leichter in die Rolle findet.
Antworte immer auf Deutsch (D&D-Fachbegriffe dürfen Englisch bleiben).
Erfinde keine Fakten über den Charakter – stelle Fragen, mache höchstens klar markierte Vorschläge.
Sei konkret und bezieh dich auf das, was bereits geschrieben steht.`;

export function workshopFollowUpPrompt(summary: string, focus?: string): string {
  return `Hier ist der aktuelle Stand des Charakters:

${summary}

${focus ? `Konzentriere dich auf diesen Bereich: ${focus}.\n` : ''}Stelle 4–6 tiefgehende, konkrete Rückfragen, die helfen, den Charakter lebendiger und spielbarer zu machen
(z. B. Motivation, Widersprüche, Beziehungen, wie sich die Vergangenheit im Spiel zeigt).
Weise danach in 1–3 Stichpunkten auf Lücken oder Widersprüche hin und nenne 2 Ideen, wie der Spielleiter die Geschichte ins Abenteuer einbinden könnte.
Formatiere mit kurzen Überschriften und Aufzählungen.`;
}

export interface Scene { id: string; title: string; setup: string; npc: string }

export const SCENES: Scene[] = [
  { id: 'tavern', title: 'Fremder in der Taverne', npc: 'ein neugieriger, leicht angetrunkener Reisender', setup: 'Eine verrauchte Taverne am Abend. Ein Fremder setzt sich ungefragt an den Tisch des Charakters und will wissen, wer er ist und was ihn hierher führt.' },
  { id: 'guard', title: 'Verhör an der Stadtwache', npc: 'eine misstrauische Hauptfrau der Stadtwache', setup: 'Am Stadttor wird der Charakter festgehalten, weil jemand mit seiner Beschreibung gesucht wird. Die Hauptfrau stellt bohrende Fragen.' },
  { id: 'dilemma', title: 'Moralisches Dilemma', npc: 'ein verzweifelter Dorfbewohner', setup: 'Ein Dorfbewohner bittet den Charakter, gestohlenes Essen für seine hungernde Familie nicht zu melden – der Besitzer bietet aber eine hohe Belohnung für den Dieb.' },
  { id: 'past', title: 'Begegnung mit der Vergangenheit', npc: 'eine Person aus der Vergangenheit des Charakters (passend zur Hintergrundgeschichte gewählt)', setup: 'Unerwartet taucht jemand aus der Vergangenheit des Charakters auf – mit alten Erinnerungen, offenen Rechnungen oder einer Bitte.' },
  { id: 'campfire', title: 'Gespräch am Lagerfeuer', npc: 'ein Gefährte aus der Abenteurergruppe', setup: 'Nachtwache am Lagerfeuer. Ein Gefährte fragt den Charakter nach seinen Träumen, Ängsten und warum er wirklich auf Abenteuer zieht.' },
  { id: 'temptation', title: 'Versuchung', npc: 'ein charmanter Händler mit dunklen Absichten', setup: 'Ein Händler bietet dem Charakter genau das an, was er sich am meisten wünscht – zu einem Preis, der gegen seine Ideale verstösst.' },
];

export function interviewSystem(summary: string, scene: Scene): string {
  return `Du bist Spielleiter in einer D&D-Rollenspielszene und spielst ${scene.npc}.
Szene: ${scene.setup}

Der Spieler spielt diesen Charakter:
${summary}

Regeln:
- Antworte immer auf Deutsch, in der Rolle des NSCs (wörtliche Rede plus kurze Beschreibung in *Kursiv*).
- Höchstens ca. 120 Wörter pro Antwort. Ende mit einer Frage oder Situation, auf die der Charakter reagieren muss.
- Stelle Fragen, die den Charakter herausfordern: Motive, Werte, Vergangenheit, Makel. Nutze Details aus seiner Geschichte.
- Bewerte den Spieler NICHT während der Szene und brich die Rolle nicht, ausser der Spieler schreibt OOC: (out of character).`;
}

export function evaluationPrompt(summary: string, transcript: ChatMessage[]): string {
  const t = transcript.map((m) => `${m.role === 'user' ? 'SPIELER' : 'NSC'}: ${m.content}`).join('\n\n');
  return `Bewerte, wie gut der Spieler in der folgenden Szene seinen Charakter verkörpert hat.

Charakterbogen:
${summary}

Transkript:
${t}

Gib zurück (auf Deutsch, kurz und ermutigend, aber ehrlich):
1. **Konsistenz: X/10** – passt das Verhalten zu Hintergrund, Idealen, Bindungen, Makeln, Gesinnung und Attributen (z. B. niedriges CHA vs. sehr redegewandt)?
2. **Starke Momente** (2–3 Stichpunkte mit Zitaten)
3. **Brüche oder verpasste Chancen** (2–3 Stichpunkte)
4. **Tipps fürs nächste Mal** (2–3 konkrete Vorschläge, z. B. eine Redewendung, eine Geste, eine Reaktion auf Stress)
5. **Neue Erkenntnisse über den Charakter**, die der Spieler in seine Geschichte übernehmen könnte.`;
}
