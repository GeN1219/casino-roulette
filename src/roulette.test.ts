import { describe, it, expect } from 'vitest';
import {
  WHEEL_ORDER,
  RED_NUMBERS,
  PAYOUT_MULTIPLIER,
  colorForNumber,
  drawWinningNumber,
  betReturn,
  settleBets,
  isBetWinner,
} from './roulette';
import type { Bet } from './types';
import {
  buildCells,
  buildSpots,
  buildColumns,
  DOZENS,
  EVEN_MONEY,
  numberAt,
} from './board';

const bet = (partial: Partial<Bet> & Pick<Bet, 'type' | 'numbers'>): Bet => ({
  id: partial.id ?? `${partial.type}-${partial.numbers.join('-')}`,
  amount: partial.amount ?? 10,
  type: partial.type,
  numbers: partial.numbers,
});

describe('ホイール配列', () => {
  it('37マスで重複がない', () => {
    expect(WHEEL_ORDER).toHaveLength(37);
    expect(new Set(WHEEL_ORDER).size).toBe(37);
  });
  it('0〜36をすべて含む', () => {
    const sorted = [...WHEEL_ORDER].sort((a, b) => a - b);
    expect(sorted).toEqual(Array.from({ length: 37 }, (_, i) => i));
  });
  it('先頭は0で、指定のヨーロピアン配列と一致する', () => {
    expect(WHEEL_ORDER[0]).toBe(0);
    expect(WHEEL_ORDER).toEqual([
      0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5,
      24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
    ]);
  });
});

describe('配色', () => {
  it('0は緑', () => {
    expect(colorForNumber(0)).toBe('green');
  });
  it('赤は18個で標準どおり', () => {
    expect(RED_NUMBERS.size).toBe(18);
    for (const n of [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]) {
      expect(colorForNumber(n)).toBe('red');
    }
  });
  it('赤でも緑でもない1〜36は黒', () => {
    for (let n = 1; n <= 36; n++) {
      if (!RED_NUMBERS.has(n)) expect(colorForNumber(n)).toBe('black');
    }
  });
  it('赤黒がそれぞれ18個ずつ', () => {
    let red = 0;
    let black = 0;
    for (let n = 1; n <= 36; n++) {
      if (colorForNumber(n) === 'red') red++;
      else black++;
    }
    expect(red).toBe(18);
    expect(black).toBe(18);
  });
});

describe('配当倍率', () => {
  it('規定どおりの倍率', () => {
    expect(PAYOUT_MULTIPLIER.straight).toBe(35);
    expect(PAYOUT_MULTIPLIER.split).toBe(17);
    expect(PAYOUT_MULTIPLIER.street).toBe(11);
    expect(PAYOUT_MULTIPLIER.corner).toBe(8);
    expect(PAYOUT_MULTIPLIER.line).toBe(5);
    expect(PAYOUT_MULTIPLIER.dozen).toBe(2);
    expect(PAYOUT_MULTIPLIER.column).toBe(2);
    expect(PAYOUT_MULTIPLIER.red).toBe(1);
    expect(PAYOUT_MULTIPLIER.black).toBe(1);
    expect(PAYOUT_MULTIPLIER.even).toBe(1);
    expect(PAYOUT_MULTIPLIER.odd).toBe(1);
    expect(PAYOUT_MULTIPLIER.low).toBe(1);
    expect(PAYOUT_MULTIPLIER.high).toBe(1);
  });
});

describe('単一ベットの払い戻し betReturn（元金＋利益）', () => {
  it('ストレート的中: 10 → 360', () => {
    expect(betReturn(bet({ type: 'straight', numbers: [17], amount: 10 }), 17)).toBe(360);
  });
  it('ストレート外れ: 0', () => {
    expect(betReturn(bet({ type: 'straight', numbers: [17], amount: 10 }), 18)).toBe(0);
  });
  it('スプリット的中: 10 → 180', () => {
    expect(betReturn(bet({ type: 'split', numbers: [1, 2], amount: 10 }), 2)).toBe(180);
  });
  it('ストリート的中: 10 → 120', () => {
    expect(betReturn(bet({ type: 'street', numbers: [1, 2, 3], amount: 10 }), 3)).toBe(120);
  });
  it('コーナー的中: 10 → 90', () => {
    expect(betReturn(bet({ type: 'corner', numbers: [1, 2, 4, 5], amount: 10 }), 5)).toBe(90);
  });
  it('ライン的中: 10 → 60', () => {
    expect(betReturn(bet({ type: 'line', numbers: [1, 2, 3, 4, 5, 6], amount: 10 }), 6)).toBe(60);
  });
  it('ダズン的中: 10 → 30', () => {
    const nums = Array.from({ length: 12 }, (_, i) => i + 1);
    expect(betReturn(bet({ type: 'dozen', numbers: nums, amount: 10 }), 12)).toBe(30);
  });
  it('赤 的中: 10 → 20 / 外れ(黒): 0 / 0は外れ', () => {
    const red = bet({ type: 'red', numbers: [...RED_NUMBERS], amount: 10 });
    expect(betReturn(red, 1)).toBe(20);
    expect(betReturn(red, 2)).toBe(0);
    expect(betReturn(red, 0)).toBe(0);
  });
  it('偶数ベットに0は含まれない', () => {
    const even = bet({
      type: 'even',
      numbers: Array.from({ length: 18 }, (_, i) => (i + 1) * 2),
      amount: 10,
    });
    expect(betReturn(even, 0)).toBe(0);
  });
});

describe('複数ベットの清算 settleBets', () => {
  it('的中と外れが混在しても正しく集計', () => {
    const bets: Bet[] = [
      bet({ id: 'a', type: 'straight', numbers: [7], amount: 5 }), // 的中 → 180
      bet({ id: 'b', type: 'red', numbers: [...RED_NUMBERS], amount: 10 }), // 7は赤=的中 → 20
      bet({ id: 'c', type: 'even', numbers: [2, 4, 6], amount: 20 }), // 外れ → 0
    ];
    const r = settleBets(bets, 7);
    expect(r.totalStake).toBe(35);
    expect(r.totalReturn).toBe(200);
    expect(r.net).toBe(165);
    expect(r.winningBetIds.sort()).toEqual(['a', 'b']);
  });

  it('全外れなら net はマイナス（賭け金総額の負）', () => {
    const bets: Bet[] = [
      bet({ id: 'a', type: 'straight', numbers: [7], amount: 5 }),
      bet({ id: 'b', type: 'black', numbers: [2, 4], amount: 10 }),
    ];
    const r = settleBets(bets, 1); // 1は赤かつ非7
    expect(r.totalStake).toBe(15);
    expect(r.totalReturn).toBe(0);
    expect(r.net).toBe(-15);
    expect(r.winningBetIds).toEqual([]);
  });

  it('ベットなしなら全て0', () => {
    const r = settleBets([], 0);
    expect(r).toEqual({ totalStake: 0, totalReturn: 0, net: 0, winningBetIds: [] });
  });
});

describe('isBetWinner', () => {
  it('カバー範囲に当たり数字が含まれるか', () => {
    expect(isBetWinner(bet({ type: 'corner', numbers: [1, 2, 4, 5] }), 4)).toBe(true);
    expect(isBetWinner(bet({ type: 'corner', numbers: [1, 2, 4, 5] }), 3)).toBe(false);
  });
});

describe('drawWinningNumber（乱数）', () => {
  it('注入したRNGの値に対して 0..36 を返す（リジェクションサンプリング）', () => {
    // 最初の値は範囲外（棄却）→ 次の値を採用
    const maxAcceptable = Math.floor(0xffffffff / 37) * 37;
    const values = [maxAcceptable + 5, 40]; // 1回目棄却, 2回目採用 → 40 % 37 = 3
    let i = 0;
    const rng = (arr: Uint32Array): Uint32Array => {
      arr[0] = values[i++];
      return arr;
    };
    expect(drawWinningNumber(rng)).toBe(3);
  });
  it('常に 0..36 の整数を返す', () => {
    for (let v = 0; v < 200; v++) {
      const rng = (arr: Uint32Array): Uint32Array => {
        arr[0] = v * 21474836; // 適当にばらけさせる
        return arr;
      };
      const n = drawWinningNumber(rng);
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(36);
    }
  });
});

describe('盤面データ board', () => {
  it('numberAt が実テーブルの並びと一致', () => {
    expect(numberAt(0, 0)).toBe(3);
    expect(numberAt(1, 0)).toBe(2);
    expect(numberAt(2, 0)).toBe(1);
    expect(numberAt(0, 11)).toBe(36);
    expect(numberAt(2, 11)).toBe(34);
  });

  it('セルは0〜36の37個で重複なし', () => {
    const cells = buildCells();
    expect(cells).toHaveLength(37);
    const nums = cells.map((c) => c.numbers[0]).sort((a, b) => a - b);
    expect(nums).toEqual(Array.from({ length: 37 }, (_, i) => i));
  });

  it('スプリットは常に隣接2数字で、カバー数字はすべて有効', () => {
    const spots = buildSpots();
    const splits = spots.filter((s) => s.type === 'split');
    for (const s of splits) {
      expect(s.numbers).toHaveLength(2);
      for (const n of s.numbers) expect(n).toBeGreaterThanOrEqual(0);
    }
    // 0のスプリットが3つある
    const zeroSplits = splits.filter((s) => s.numbers.includes(0));
    expect(zeroSplits).toHaveLength(3);
  });

  it('ストリートは12個、それぞれ3数字', () => {
    const streets = buildSpots().filter((s) => s.type === 'street');
    expect(streets).toHaveLength(12);
    for (const s of streets) expect(s.numbers).toHaveLength(3);
    // 全ストリートの和集合は1〜36
    const all = new Set(streets.flatMap((s) => s.numbers));
    expect(all.size).toBe(36);
  });

  it('コーナーは22個、それぞれ4数字', () => {
    const corners = buildSpots().filter((s) => s.type === 'corner');
    expect(corners).toHaveLength(22);
    for (const c of corners) expect(c.numbers).toHaveLength(4);
  });

  it('ラインは11個、それぞれ6数字', () => {
    const lines = buildSpots().filter((s) => s.type === 'line');
    expect(lines).toHaveLength(11);
    for (const l of lines) expect(l.numbers).toHaveLength(6);
  });

  it('コラムは3つ、各12数字で、和集合が1〜36', () => {
    const cols = buildColumns();
    expect(cols).toHaveLength(3);
    const all = new Set<number>();
    for (const c of cols) {
      expect(c.numbers).toHaveLength(12);
      c.numbers.forEach((n) => all.add(n));
    }
    expect(all.size).toBe(36);
  });

  it('ダズンは3つ、各12数字', () => {
    expect(DOZENS).toHaveLength(3);
    for (const d of DOZENS) expect(d.numbers).toHaveLength(12);
    expect(DOZENS.flatMap((d) => d.numbers).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 36 }, (_, i) => i + 1),
    );
  });

  it('イーブンマネー: 赤黒/奇偶/ハイローの数が正しい', () => {
    const get = (id: string) => EVEN_MONEY.find((e) => e.id === id)!;
    expect(get('red').numbers).toHaveLength(18);
    expect(get('black').numbers).toHaveLength(18);
    expect(get('even').numbers).toHaveLength(18);
    expect(get('odd').numbers).toHaveLength(18);
    expect(get('low').numbers).toHaveLength(18);
    expect(get('high').numbers).toHaveLength(18);
    // 0はどのイーブンマネーにも含まれない
    for (const e of EVEN_MONEY) expect(e.numbers).not.toContain(0);
  });
});
