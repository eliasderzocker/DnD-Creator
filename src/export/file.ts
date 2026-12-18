import type { Character } from '../model/types';
import { CharacterSchema } from '../model/schema';

export const exportCharacterText = (c: Character) => JSON.stringify({ format: 'dnd-creator/character@1', character: c }, null, 2);

export function parseCharacterFile(text: string): Character {
  const json = JSON.parse(text);
  return CharacterSchema.parse(json?.character ?? json);
}

export function downloadText(filename: string, text: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const safeFileName = (s: string) => s.replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 60) || 'charakter';
