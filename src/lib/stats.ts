import type { SpinResult } from '../types';

export interface Stats {
  total: number;
  red: number;
  black: number;
  green: number;
  even: number;
  odd: number;
  hot: number[];
  cold: number[];
}

/** 履歴から統計を算出。ホット/コールドは出現頻度の上位/下位。 */
export function computeStats(history: SpinResult[]): Stats {
  let red = 0;
  let black = 0;
  let green = 0;
  let even = 0;
  let odd = 0;
  const counts = new Map<number, number>();

  for (const r of history) {
    if (r.color === 'red') red++;
    else if (r.color === 'black') black++;
    else green++;
    if (r.number !== 0) {
      if (r.number % 2 === 0) even++;
      else odd++;
    }
    counts.set(r.number, (counts.get(r.number) ?? 0) + 1);
  }

  const seen = [...counts.entries()];
  // 出現回数で降順（ホット）、同数は番号昇順で安定化
  const byHot = [...seen].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  const hot = byHot.slice(0, 3).map(([n]) => n);
  // コールド: 出現した番号の中で最少（履歴が少ないとき用）
  const byCold = [...seen].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const cold = byCold.slice(0, 3).map(([n]) => n);

  return {
    total: history.length,
    red,
    black,
    green,
    even,
    odd,
    hot,
    cold,
  };
}
