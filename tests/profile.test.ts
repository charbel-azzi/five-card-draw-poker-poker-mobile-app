import { describe, expect, it } from 'vitest';
import { loadProfile, parseBalance, saveBalance, saveOpponents } from '../src/store/profile';
import { memoryKV } from '../src/store/storage';

describe('profile', () => {
  it('first launch: 1,000 chips and 3 opponents', async () => {
    expect(await loadProfile(memoryKV())).toEqual({ balance: 1000, opponents: 3 });
  });
  it('remembers the balance and the opponent count', async () => {
    const kv = memoryKV();
    await saveBalance(kv, 12450);
    await saveOpponents(kv, 2);
    expect(await loadProfile(kv)).toEqual({ balance: 12450, opponents: 2 });
    expect(JSON.parse(kv.data['fcd.balance'])).toEqual({ v: 1, balance: 12450 });
  });
  it('falls back to 1,000 for missing or unreadable data', () => {
    expect(parseBalance(null)).toBe(1000);
    expect(parseBalance('{oops')).toBe(1000);
    expect(parseBalance('{"v":1,"balance":-5}')).toBe(1000);
    expect(parseBalance('{"v":1,"balance":2.5}')).toBe(1000);
    expect(parseBalance('{"v":1,"balance":0}')).toBe(0);
  });
  it('ignores an invalid opponent count', async () => {
    expect((await loadProfile(memoryKV({ 'fcd.opponents': '9' }))).opponents).toBe(3);
  });
});
