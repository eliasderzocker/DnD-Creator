import { useRoute } from './router';
import { SourcesPage } from './pages/SourcesPage';
import { CharactersPage } from './pages/CharactersPage';
import { SettingsPage } from './pages/SettingsPage';
import { Builder } from './builder/Builder';
import { PrintSheet } from './sheet/PrintSheet';
import { useCharacters } from '../store/characters';

export function App() {
  const route = useRoute();
  const [page, id, sub] = route;
  const character = useCharacters((s) => s.characters.find((c) => c.id === id));

  let body;
  if (page === 'sources') body = <SourcesPage />;
  else if (page === 'settings') body = <SettingsPage />;
  else if (page === 'char' && character && sub === 'sheet') body = <PrintSheet character={character} />;
  else if (page === 'char' && character) body = <Builder key={character.id} character={character} step={sub} />;
  else if (page === 'char') body = <div className="page"><p>Charakter nicht gefunden.</p><a href="#/">Zur Übersicht</a></div>;
  else body = <CharactersPage />;

  return (
    <div className="app">
      <header className="topbar no-print">
        <a href="#/" className="brand">⚔ DnD-Creator</a>
        <nav>
          <a href="#/" className={!page || page === 'char' ? 'active' : ''}>Charaktere</a>
          <a href="#/sources" className={page === 'sources' ? 'active' : ''}>Quellen</a>
          <a href="#/settings" className={page === 'settings' ? 'active' : ''}>Einstellungen</a>
        </nav>
      </header>
      <main>{body}</main>
    </div>
  );
}
