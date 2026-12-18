import type { Character } from '../../model/types';
export function Builder({ character }: { character: Character; step?: string }) {
  return <div className="page">{character.name}</div>;
}
