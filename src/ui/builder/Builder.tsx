import type { Character } from '../../model/types';
import { StatsPanel } from './StatsPanel';
import { BasicsStep, SpeciesStep, ClassStep } from './steps1';
import { AbilitiesStep } from './AbilitiesStep';
import { BackgroundStep, EquipmentStep, SpellsStep } from './steps2';
import { StoryWorkshop } from '../story/Workshop';
import { Interview } from '../story/Interview';
import { ReviewStep } from './ReviewStep';
import { useBuilder } from './useBuilder';

export const STEPS: { id: string; label: string; done: (c: Character) => boolean }[] = [
  { id: 'basics', label: 'Grundlagen', done: (c) => c.name !== 'Neuer Charakter' && !!c.name },
  { id: 'species', label: 'Spezies', done: (c) => !!c.speciesId },
  { id: 'class', label: 'Klasse', done: (c) => c.classes.length > 0 },
  { id: 'background', label: 'Hintergrund', done: (c) => !!c.backgroundId },
  { id: 'abilities', label: 'Attribute', done: (c) => Object.values(c.baseScores).some((v) => v !== 8) },
  { id: 'equipment', label: 'Ausrüstung', done: (c) => c.inventory.length > 0 },
  { id: 'spells', label: 'Zauber', done: (c) => c.spellIds.length > 0 },
  { id: 'story', label: 'Geschichte', done: (c) => Object.values(c.story).filter(Boolean).length >= 4 },
  { id: 'interview', label: 'In-Character', done: () => false },
  { id: 'review', label: 'Übersicht & Export', done: () => false },
];

export function Builder({ character, step = 'basics' }: { character: Character; step?: string }) {
  const { c } = useBuilder(character);
  const idx = Math.max(0, STEPS.findIndex((s) => s.id === step));
  const cur = STEPS[idx].id;
  const body =
    cur === 'species' ? <SpeciesStep character={c} />
    : cur === 'class' ? <ClassStep character={c} />
    : cur === 'abilities' ? <AbilitiesStep character={c} />
    : cur === 'background' ? <BackgroundStep character={c} />
    : cur === 'equipment' ? <EquipmentStep character={c} />
    : cur === 'spells' ? <SpellsStep character={c} />
    : cur === 'story' ? <StoryWorkshop character={c} />
    : cur === 'interview' ? <Interview character={c} />
    : cur === 'review' ? <ReviewStep character={c} />
    : <BasicsStep character={c} />;
  return (
    <div className="builder">
      <nav className="steps no-print" aria-label="Schritte">
        {STEPS.map((s) => (
          <a key={s.id} href={`#/char/${c.id}/${s.id}`} className={`${s.id === cur ? 'active' : ''} ${s.done(c) ? 'done' : ''}`}>{s.label}</a>
        ))}
      </nav>
      <section>
        {body}
        <div className="nav-buttons no-print">
          {idx > 0 ? <a className="button ghost" href={`#/char/${c.id}/${STEPS[idx - 1].id}`}>← {STEPS[idx - 1].label}</a> : <span />}
          {idx < STEPS.length - 1 && <a className="button" href={`#/char/${c.id}/${STEPS[idx + 1].id}`}>{STEPS[idx + 1].label} →</a>}
        </div>
      </section>
      <StatsPanel character={c} />
    </div>
  );
}
