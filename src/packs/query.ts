import type { Pack, EntityKind, EntityOf } from '../model/types';

export function getOptions<K extends EntityKind>(kind: K, packs: Pack[]): EntityOf<K>[] {
  return packs.flatMap((p) => p[kind] as EntityOf<K>[]);
}

export function findEntity<K extends EntityKind>(kind: K, id: string | undefined, packs: Pack[]): EntityOf<K> | undefined {
  if (!id) return undefined;
  for (const p of packs) {
    const hit = (p[kind] as EntityOf<K>[]).find((e) => e.id === id);
    if (hit) return hit;
  }
  return undefined;
}

export function packName(packId: string, packs: Pack[]): string {
  return packs.find((p) => p.id === packId)?.name ?? packId;
}
