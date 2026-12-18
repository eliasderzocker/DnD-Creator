import type { ReactNode } from 'react';
import type { Edition, Pack } from '../model/types';

export const EditionBadge = ({ edition }: { edition: Edition }) => (
  <span className={`badge ed-${edition}`}>{edition === '2014' ? '5e' : '5.5e'}</span>
);

export function SourceTag({ packId, packs, enabled }: { packId: string; packs: Pack[]; enabled?: boolean }) {
  const p = packs.find((x) => x.id === packId);
  return (
    <span className={`source ${enabled === false ? 'disabled' : ''}`} title={p?.attribution}>
      {p?.name ?? packId}
      {enabled === false && ' · Quelle deaktiviert'}
    </span>
  );
}

export function Markdownish({ text }: { text: string }) {
  // Minimal formatting: paragraphs + **bold**.
  return (
    <>
      {text.split(/\n{2,}/).map((para, i) => (
        <p key={i}>
          {para.split(/(\*\*[^*]+\*\*)/).map((part, j) =>
            part.startsWith('**') ? <strong key={j}>{part.slice(2, -2)}</strong> : <span key={j}>{part}</span>,
          )}
        </p>
      ))}
    </>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="hint">{hint}</span>}
    </label>
  );
}
