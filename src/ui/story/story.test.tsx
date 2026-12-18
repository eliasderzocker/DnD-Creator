import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { StoryWorkshop } from './Workshop';
import { Interview } from './Interview';
import { useCharacters } from '../../store/characters';
import { useSettings } from '../../store/settings';

vi.mock('../../ai/claude', () => ({ askClaude: vi.fn(async () => 'Was hat dich damals wirklich vertrieben?') }));

function setup(apiKey = '') {
  localStorage.clear();
  useSettings.setState({ ...useSettings.getInitialState(), apiKey });
  useCharacters.setState(useCharacters.getInitialState());
  const id = useCharacters.getState().create('2024');
  return useCharacters.getState().characters.find((c) => c.id === id)!;
}

it('saves story answers to the character', () => {
  const c = setup();
  render(<StoryWorkshop character={c} />);
  fireEvent.change(screen.getByLabelText(/Herkunft/), { target: { value: 'Ein Fischerdorf' } });
  expect(useCharacters.getState().characters[0].story.origin).toBe('Ein Fischerdorf');
});

it('disables AI buttons without key and explains why', () => {
  const c = setup('');
  render(<StoryWorkshop character={c} />);
  expect(screen.getByRole('button', { name: /KI-Rückfragen/ })).toBeDisabled();
  expect(screen.getByText(/API-Schlüssel/)).toBeInTheDocument();
});

it('shows AI follow-up questions with a key', async () => {
  const c = setup('sk-x');
  render(<StoryWorkshop character={c} />);
  fireEvent.click(screen.getByRole('button', { name: /KI-Rückfragen/ }));
  await waitFor(() => expect(screen.getByText(/wirklich vertrieben/)).toBeInTheDocument());
});

it('runs an interview scene', async () => {
  const c = setup('sk-x');
  render(<Interview character={c} />);
  fireEvent.click(screen.getAllByRole('button', { name: /Szene starten/ })[0]);
  await waitFor(() => expect(screen.getByText(/wirklich vertrieben/)).toBeInTheDocument());
  fireEvent.change(screen.getByLabelText(/Deine Antwort/), { target: { value: 'Ich schweige.' } });
  fireEvent.click(screen.getByRole('button', { name: /Senden/ }));
  await waitFor(() => expect(screen.getByText('Ich schweige.')).toBeInTheDocument());
  expect(screen.getByRole('button', { name: /Bewertung/ })).toBeEnabled();
});
