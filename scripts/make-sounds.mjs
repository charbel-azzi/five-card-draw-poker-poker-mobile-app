// Generates the four short sound effects bundled with the app (no music, no downloads).
// Usage: node scripts/make-sounds.mjs  -> assets/sounds/{deal,chip,check,win}.wav
import { writeFileSync, mkdirSync } from 'node:fs';
const RATE = 22050;
function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(Math.max(-1, Math.min(1, s)) * 32767 | 0, i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}
let seed = 1; const noise = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 0x80000000) - 1;
const gen = (sec, f) => Array.from({ length: Math.floor(RATE * sec) }, (_, i) => f(i / RATE));
const sounds = {
  deal: gen(0.08, (t) => noise() * Math.exp(-t * 60) * 0.5),
  chip: gen(0.12, (t) => (Math.sin(2 * Math.PI * 3200 * t) + Math.sin(2 * Math.PI * 4100 * t)) * Math.exp(-t * 45) * 0.3),
  check: gen(0.1, (t) => (Math.sin(2 * Math.PI * 140 * t) + noise() * 0.3) * Math.exp(-t * 50) * 0.6),
  win: gen(0.5, (t) => [523, 659, 784].reduce((a, f, k) => a + (t > k * 0.1 ? Math.sin(2 * Math.PI * f * t) * Math.exp(-(t - k * 0.1) * 6) : 0), 0) * 0.25),
};
mkdirSync('assets/sounds', { recursive: true });
for (const [k, s] of Object.entries(sounds)) writeFileSync(`assets/sounds/${k}.wav`, wav(s));
console.log('ok');
