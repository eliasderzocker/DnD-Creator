import { useMemo, useState, type ReactNode } from 'react';
import type { Pack } from '../../model/types';
import { SourceTag, Markdownish } from '../components';

interface Base { id: string; name: string; packId: string; description: string }

export function OptionPicker<T extends Base>(props: {
  items: T[];
  selectedId?: string;
  onSelect: (item: T) => void;
  packs: Pack[];
  isEnabled: (packId: string) => boolean;
  summary?: (item: T) => ReactNode;
  detail?: (item: T) => ReactNode;
  emptyText?: string;
}) {
  const [q, setQ] = useState('');
  const [preview, setPreview] = useState<string | undefined>(props.selectedId);
  const list = useMemo(() => {
    const ql = q.toLowerCase();
    return props.items.filter((i) => !ql || i.name.toLowerCase().includes(ql)).sort((a, b) => a.name.localeCompare(b.name));
  }, [props.items, q]);
  const selected = props.items.find((i) => i.id === props.selectedId);
  const shown = props.items.find((i) => i.id === preview) ?? selected;

  return (
    <div>
      {props.selectedId && !selected && (
        <div className="banner warn">Die aktuelle Auswahl ({props.selectedId}) stammt aus einer deaktivierten Quelle oder einer anderen Edition. Sie bleibt erhalten, bis du etwas anderes wählst.</div>
      )}
      <div className="searchbar">
        <input type="search" placeholder="Suchen…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Suchen" />
        <span className="muted small">{list.length} Optionen</span>
      </div>
      {list.length === 0 && <p className="muted">{props.emptyText ?? 'Keine Optionen in den aktiven Quellen.'}</p>}
      <div className="option-grid">
        {list.map((i) => (
          <button
            key={i.id}
            type="button"
            className={`card option ghost ${i.id === props.selectedId ? 'selected' : ''}`}
            style={{ textAlign: 'left' }}
            onClick={() => { props.onSelect(i); setPreview(i.id); }}
            onMouseEnter={() => setPreview(i.id)}
          >
            <h3>{i.name}</h3>
            <SourceTag packId={i.packId} packs={props.packs} enabled={props.isEnabled(i.packId)} />
            {props.summary && <div className="small muted">{props.summary(i)}</div>}
          </button>
        ))}
      </div>
      {shown && (
        <div className="card detail-card">
          <h2>{shown.name} {shown.id === props.selectedId && <span className="badge ed-2024">gewählt</span>}</h2>
          {props.detail?.(shown)}
          <div className="detail small"><Markdownish text={shown.description} /></div>
        </div>
      )}
    </div>
  );
}
