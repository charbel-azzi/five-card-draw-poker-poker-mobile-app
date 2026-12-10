/** Computer opponents: generated names and avatar colours (coloured initials, no image assets). */
export const OPPONENT_NAMES = ['Ben', 'Dev', 'Cleo', 'Ava', 'Finn', 'Maya', 'Leo', 'Iris', 'Omar', 'Nora', 'Sami', 'Tess', 'Hugo', 'Zoe'];
export const AVATAR_COLORS = ['#3b82c4', '#d9782d', '#8e5cc7', '#c94f7c', '#2f9e8f', '#b5872c', '#5b7f2a'];

export function nextName(taken: string[], rngInt: (n: number) => number): string {
  const free = OPPONENT_NAMES.filter((n) => !taken.includes(n));
  const pool = free.length ? free : OPPONENT_NAMES;
  return pool[rngInt(pool.length)];
}

export function colorFor(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}
