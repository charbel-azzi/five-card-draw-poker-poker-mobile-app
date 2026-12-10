import { KV } from './storage';

export const SETTINGS_KEY = 'fcd.settings';

export interface Settings {
  sound: boolean;
  animations: boolean;
}

export function defaultSettings(reduceMotion: boolean): Settings {
  return { sound: true, animations: !reduceMotion };
}

export function parseSettings(raw: string | null, reduceMotion: boolean): Settings {
  const d = defaultSettings(reduceMotion);
  if (raw == null) return d;
  try {
    const p = JSON.parse(raw);
    return {
      sound: typeof p?.sound === 'boolean' ? p.sound : d.sound,
      animations: typeof p?.animations === 'boolean' ? p.animations : d.animations,
    };
  } catch {
    return d;
  }
}

export async function loadSettings(kv: KV, reduceMotion: boolean): Promise<Settings> {
  return parseSettings(await kv.getItem(SETTINGS_KEY).catch(() => null), reduceMotion);
}

export async function saveSettings(kv: KV, s: Settings): Promise<void> {
  await kv.setItem(SETTINGS_KEY, JSON.stringify({ v: 1, sound: s.sound, animations: s.animations }));
}
