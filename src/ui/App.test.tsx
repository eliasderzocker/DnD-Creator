import { render, screen, fireEvent, act } from '@testing-library/react';
import { App } from './App';
import { useCharacters } from '../store/characters';

it('remounts the builder when switching characters so per-character UI state does not leak', async () => {
  localStorage.clear();
  useCharacters.setState(useCharacters.getInitialState());
  const a = useCharacters.getState().create('2014');
  const b = useCharacters.getState().create('2014');
  window.location.hash = `#/char/${a}/basics`;
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /Charakter-Idee würfeln/ }));
  expect(screen.getByRole('button', { name: 'übernehmen' })).toBeInTheDocument();
  await act(async () => { window.location.hash = `#/char/${b}/basics`; window.dispatchEvent(new HashChangeEvent('hashchange')); });
  expect(screen.queryByRole('button', { name: 'übernehmen' })).not.toBeInTheDocument();
});
