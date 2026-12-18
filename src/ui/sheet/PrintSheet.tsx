import type { Character } from '../../model/types';
export function PrintSheet({ character }: { character: Character }) {
  return <div className="page">{character.name}</div>;
}
