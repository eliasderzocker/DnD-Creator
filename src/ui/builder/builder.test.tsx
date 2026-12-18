import { render, screen, fireEvent, within } from '@testing-library/react';
import { Builder } from './Builder';
import { useCharacters } from '../../store/characters';
import { useSettings } from '../../store/settings';
import { deriveStats } from '../../rules/derive';
import { allPacks } from '../../store/settings';

function setup(edition: '2014' | '2024' = '2014') {
  localStorage.clear();
  useSettings.setState(useSettings.getInitialState());
  useCharacters.setState(useCharacters.getInitialState());
  const id = useCharacters.getState().create(edition);
  return id;
}
const char = (id: string) => useCharacters.getState().characters.find((c) => c.id === id)!;
function renderStep(id: string, step: string) {
  return render(<Builder character={char(id)} step={step} />);
}

it('shows the step navigation and live stats panel', () => {
  const id = setup();
  renderStep(id, 'basics');
  expect(within(screen.getByRole('navigation', { name: 'Schritte' })).getByRole('link', { name: 'Spezies' })).toBeInTheDocument();
  expect(screen.getByText(/Trefferpunkte/)).toBeInTheDocument();
});

it('selecting a species stores it and only shows the character edition by default', () => {
  const id = setup('2014');
  renderStep(id, 'species');
  expect(screen.queryByText('Goliath')).not.toBeInTheDocument(); // 2024 only
  fireEvent.click(screen.getByRole('button', { name: /^Human/ }));
  expect(char(id).speciesId).toBe('srd_human');
});

it('choosing a class and skills builds a L1 fighter with 12 HP at Con 14', () => {
  const id = setup('2014');
  useCharacters.getState().update(id, { baseScores: { str: 15, dex: 12, con: 14, int: 8, wis: 10, cha: 10 }, abilityMethod: 'manual' });
  renderStep(id, 'class');
  fireEvent.click(screen.getByRole('button', { name: /^Fighter/ }));
  expect(char(id).classes).toEqual([{ classId: 'srd_fighter', level: 1 }]);
  const d = deriveStats(char(id), allPacks(useSettings.getState()));
  expect(d.maxHp).toBe(12);
});

it('limits class skill picks to the class count', () => {
  const id = setup('2014');
  useCharacters.getState().update(id, { classes: [{ classId: 'srd_fighter', level: 1 }] });
  renderStep(id, 'class');
  const box = screen.getByRole('group', { name: /Fertigkeiten/ });
  fireEvent.click(within(box).getByLabelText('Athletics'));
  fireEvent.click(within(box).getByLabelText('Perception'));
  expect(within(box).getByLabelText('Survival')).toBeDisabled();
  expect(char(id).skillProficiencies).toEqual(['athletics', 'perception']);
});

it('point buy blocks overspending', () => {
  const id = setup('2014');
  renderStep(id, 'abilities');
  const str = screen.getByLabelText('STR erhöhen');
  for (let i = 0; i < 7; i++) fireEvent.click(str);
  expect(char(id).baseScores.str).toBe(15);
  expect(str).toBeDisabled();
});

it('spell step disables selection past the limit', () => {
  const id = setup('2014');
  useCharacters.getState().update(id, { classes: [{ classId: 'srd_sorcerer', level: 1 }] });
  renderStep(id, 'spells');
  expect(screen.getByText(/Zauber: 0 \/ 2/)).toBeInTheDocument();
  const rows = screen.getAllByRole('checkbox', { name: /Grad 1/ });
  fireEvent.click(rows[0]);
  fireEvent.click(rows[1]);
  expect(char(id).spellIds).toHaveLength(2);
  expect(rows[2]).toBeDisabled();
  expect(screen.queryByRole('checkbox', { name: /Grad 2/ })).not.toBeInTheDocument();
});
