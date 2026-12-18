import type { Scores } from '../model/types';
import { ABILITIES } from '../model/schema';

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];
export const POINT_BUY_BUDGET = 27;
const COST: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };

export const mod = (score: number) => Math.floor((score - 10) / 2);
export const fmtMod = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

export function pointBuyCost(s: Scores): number {
  return ABILITIES.reduce((sum, a) => sum + (COST[s[a]] ?? Infinity), 0);
}

export function validatePointBuy(s: Scores): string | null {
  if (ABILITIES.some((a) => s[a] < 8 || s[a] > 15)) return 'Beim Point Buy liegt jeder Wert zwischen 8 und 15.';
  const cost = pointBuyCost(s);
  if (cost > POINT_BUY_BUDGET) return `Zu viele Punkte ausgegeben: ${cost} von ${POINT_BUY_BUDGET}.`;
  return null;
}

export function roll4d6DropLowest(rng: () => number = Math.random): number {
  const dice = Array.from({ length: 4 }, () => Math.floor(rng() * 6) + 1).sort((a, b) => a - b);
  return dice[1] + dice[2] + dice[3];
}

export const proficiencyBonus = (level: number) => 2 + Math.floor((Math.max(1, level) - 1) / 4);
