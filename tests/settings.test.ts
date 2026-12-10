import { describe, expect, it } from 'vitest';
import { loadSettings, parseSettings, saveSettings } from '../src/store/settings';
import { memoryKV } from '../src/store/storage';

describe('settings', () => {
  it('defaults: sound on, animations on', async () => {
    expect(await loadSettings(memoryKV(), false)).toEqual({ sound: true, animations: true });
  });
  it('animations off on first launch when the phone asks for reduced motion', async () => {
    expect(await loadSettings(memoryKV(), true)).toEqual({ sound: true, animations: false });
  });
  it('saved choices win over the default', async () => {
    const kv = memoryKV();
    await saveSettings(kv, { sound: false, animations: true });
    expect(await loadSettings(kv, true)).toEqual({ sound: false, animations: true });
  });
  it('unreadable data falls back to the defaults', () => {
    expect(parseSettings('nope', false)).toEqual({ sound: true, animations: true });
  });
});
