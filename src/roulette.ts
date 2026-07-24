import type { Bet, BetType, PocketColor, SpinResult } from './types';

/**
 * ホイール上の数字の並び（ヨーロピアン・シングルゼロ配列）。
 * 実際のホイールと同じ順序。時計回り。
 */
export const WHEEL_ORDER: readonly number[] = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24,
  16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

/** 赤の数字（標準配色） */
export const RED_NUMBERS: ReadonlySet<number> = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

/** 配当倍率（純利益の倍率）。実際に戻る額は amount * (multiplier + 1)。 */
export const PAYOUT_MULTIPLIER: Record<BetType, number> = {
  straight: 35,
  split: 17,
  street: 11,
  corner: 8,
  line: 5,
  dozen: 2,
  column: 2,
  red: 1,
  black: 1,
  even: 1,
  odd: 1,
  low: 1,
  high: 1,
};

/** 数字の色を返す。0 は緑。 */
export function colorForNumber(n: number): PocketColor {
  if (n === 0) return 'green';
  return RED_NUMBERS.has(n) ? 'red' : 'black';
}

/** スピン結果オブジェクトを組み立てる。 */
export function toSpinResult(n: number): SpinResult {
  return { number: n, color: colorForNumber(n) };
}

/**
 * crypto.getRandomValues を用いて 0〜36 の一様乱数を公正に引く。
 * モジュロ・バイアスを避けるため、範囲外の値は棄却（リジェクションサンプリング）。
 */
export function drawWinningNumber(
  rng: (arr: Uint32Array) => Uint32Array = defaultRng,
): number {
  const range = 37; // 0..36
  const maxAcceptable = Math.floor(0xffffffff / range) * range;
  const buf = new Uint32Array(1);
  // 期待反復回数はごくわずか。安全のため上限も設ける。
  for (let i = 0; i < 1000; i++) {
    const v = rng(buf)[0];
    if (v < maxAcceptable) {
      return v % range;
    }
  }
  // 到達しないが型安全のためのフォールバック。
  return rng(buf)[0] % range;
}

function defaultRng(arr: Uint32Array): Uint32Array {
  crypto.getRandomValues(arr);
  return arr;
}

/** そのベットが当たり数字をカバーしているか。 */
export function isBetWinner(bet: Bet, winningNumber: number): boolean {
  return bet.numbers.includes(winningNumber);
}

/** 単一ベットの払い戻し（元金＋利益）。ハズレは 0。 */
export function betReturn(bet: Bet, winningNumber: number): number {
  if (!isBetWinner(bet, winningNumber)) return 0;
  return bet.amount * (PAYOUT_MULTIPLIER[bet.type] + 1);
}

export interface SettlementResult {
  /** 賭け金の総額 */
  totalStake: number;
  /** 払い戻しの総額（元金＋利益。ハズレ分は含まない） */
  totalReturn: number;
  /** 純損益（totalReturn - totalStake） */
  net: number;
  /** 当たったベットのID */
  winningBetIds: string[];
}

/**
 * すべてのベットを当たり数字に対して清算する。
 *
 * 精算モデル: スピン開始時に賭け金を残高から差し引き済みとする。
 * この関数が返す totalReturn を残高に足し戻す。
 */
export function settleBets(bets: Bet[], winningNumber: number): SettlementResult {
  let totalStake = 0;
  let totalReturn = 0;
  const winningBetIds: string[] = [];
  for (const bet of bets) {
    totalStake += bet.amount;
    const ret = betReturn(bet, winningNumber);
    if (ret > 0) {
      totalReturn += ret;
      winningBetIds.push(bet.id);
    }
  }
  return {
    totalStake,
    totalReturn,
    net: totalReturn - totalStake,
    winningBetIds,
  };
}
