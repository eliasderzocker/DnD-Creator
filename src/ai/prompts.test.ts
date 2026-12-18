import { characterSummary, workshopSystem, interviewSystem, evaluationPrompt, SCENES } from './prompts';
import { loadBundledPacks } from '../packs/registry';
import { testChar } from '../rules/testChar';
import { StorySchema } from '../model/schema';

const packs = loadBundledPacks();

it('summarizes the character with species, class, background and story', () => {
  const c = testChar({ name: 'Mira', speciesId: 'srd_human', classes: [{ classId: 'srd_wizard', level: 3 }], backgroundId: 'srd_acolyte', story: StorySchema.parse({ flaws: 'Zu neugierig', goals: 'Das verlorene Buch finden' }) });
  const s = characterSummary(c, packs);
  expect(s).toContain('Mira');
  expect(s).toContain('Human');
  expect(s).toContain('Wizard 3');
  expect(s).toContain('Acolyte');
  expect(s).toContain('Zu neugierig');
  expect(s).toContain('Das verlorene Buch finden');
});

it('builds system prompts that mention German and the scene', () => {
  expect(workshopSystem).toMatch(/Deutsch/);
  const sys = interviewSystem('Mira…', SCENES[0]);
  expect(sys).toContain(SCENES[0].setup);
  expect(sys).toContain('Mira…');
});

it('evaluation prompt contains the transcript', () => {
  const p = evaluationPrompt('Mira…', [{ role: 'assistant', content: 'Wer bist du?' }, { role: 'user', content: 'Ich bin Mira.' }]);
  expect(p).toContain('Wer bist du?');
  expect(p).toContain('Ich bin Mira.');
  expect(p).toMatch(/1.*10/);
});
