import { RULES, STARTING_BALANCE } from '../engine/rules';
import { KV } from './storage';

export const BALANCE_KEY = 'fcd.balance';
export const OPPONENTS_KEY = 'fcd.opponents';

export function parseBalance(raw: string | null): number {
  if (raw == null) return STARTING_BALANCE;
  try {
    const parsed = JSON.parse(raw);
    const value = typeof parsed === 'object' && parsed !== null ? parsed.balance : parsed;
    if (typeof value === 'number' && Number.isInteger(value) && value >= 0) return value;
  } catch {}
  return STARTING_BALANCE;
}

export function parseOpponents(raw: string | null): number {
  const n = Number(raw);
  return Number.isInteger(n) && n >= RULES.minOpponents && n <= RULES.maxOpponents ? n : RULES.defaultOpponents;
}

export interface Profile {
  balance: number;
  opponents: number;
}

export async function loadProfile(kv: KV): Promise<Profile> {
  const [b, o] = await Promise.all([kv.getItem(BALANCE_KEY).catch(() => null), kv.getItem(OPPONENTS_KEY).catch(() => null)]);
  return { balance: parseBalance(b), opponents: parseOpponents(o) };
}

export async function saveBalance(kv: KV, balance: number): Promise<void> {
  if (!Number.isInteger(balance) || balance < 0) return;
  await kv.setItem(BALANCE_KEY, JSON.stringify({ v: 1, balance }));
}

export async function saveOpponents(kv: KV, n: number): Promise<void> {
  await kv.setItem(OPPONENTS_KEY, String(parseOpponents(String(n))));
}
