import { vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SourcesPage } from './SourcesPage';
import { useSettings } from '../../store/settings';

beforeEach(() => {
  localStorage.clear();
  useSettings.setState(useSettings.getInitialState());
});

it('lists bundled packs grouped by category with license', () => {
  render(<SourcesPage />);
  expect(screen.getByText('SRD 5.1 (5e Core Rules)')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /Drittanbieter/ })).toBeInTheDocument();
  expect(screen.getAllByText(/CC-BY-4.0/).length).toBeGreaterThan(0);
});

it('toggles a pack', () => {
  render(<SourcesPage />);
  const box = screen.getByRole('checkbox', { name: /Deep Magic \(Kobold Press\)/ });
  expect(box).not.toBeChecked();
  fireEvent.click(box);
  expect(useSettings.getState().enabledPackIds).toContain('kp-deep-magic');
});

it('shows an edition conflict banner when both editions are enabled', () => {
  render(<SourcesPage />);
  expect(screen.getByRole('alert')).toHaveTextContent(/2014.*2024/);
});

it('shows an error when importing an invalid file', async () => {
  render(<SourcesPage />);
  const input = screen.getByLabelText(/Paket importieren/);
  const file = new File(['{bad'], 'bad.json', { type: 'application/json' });
  fireEvent.change(input, { target: { files: [file] } });
  await waitFor(() => expect(screen.getByText(/Ungültiges JSON/)).toBeInTheDocument());
});

it('asks before replacing an already imported pack with the same id', async () => {
  const pack = { id: 'hb', name: 'HB', edition: '2014', category: 'homebrew', license: '', attribution: '' };
  useSettings.getState().addPack({ ...pack, name: 'Old', species: [], classes: [], subclasses: [], backgrounds: [], feats: [], spells: [], items: [] } as never);
  const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
  render(<SourcesPage />);
  fireEvent.change(screen.getByLabelText(/Paket importieren/), { target: { files: [new File([JSON.stringify({ ...pack, name: 'New' })], 'p.json')] } });
  await waitFor(() => expect(confirmSpy).toHaveBeenCalled());
  expect(useSettings.getState().importedPacks.find((p) => p.id === 'hb')?.name).toBe('Old');
  confirmSpy.mockRestore();
});
