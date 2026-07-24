import type { BetType } from './types';
import { RED_NUMBERS } from './roulette';

/**
 * ベット盤のレイアウトを幾何情報つきで生成する。
 *
 * 数字の並び（テーブル上の見た目）:
 *   上段(vr=0): 3,6,9,...,36   ← 3rd column
 *   中段(vr=1): 2,5,8,...,35   ← 2nd column
 *   下段(vr=2): 1,4,7,...,34   ← 1st column
 *   左に 0 が縦3マス分をまたいで配置される。
 *
 * number(vr, vc) = 3*vc + (3 - vr)   （vr:0..2, vc:0..11）
 */

export const CELL = 64; // 1マスの一辺(px)
export const ZERO_W = CELL; // 0 マスの横幅
export const GRID_COLS = 12;
export const GRID_ROWS = 3;

/** 数字グリッドの左端オフセット（0マスの分だけ右にずれる） */
export const GRID_X0 = ZERO_W;
/** 数字グリッドの上端オフセット */
export const GRID_Y0 = 0;

export function numberAt(vr: number, vc: number): number {
  return 3 * vc + (3 - vr);
}

/** グリッド全体の描画サイズ */
export const NUMBERS_W = GRID_X0 + GRID_COLS * CELL;
export const NUMBERS_H = GRID_ROWS * CELL;

export interface Cell {
  id: string;
  type: 'straight';
  numbers: number[];
  x: number;
  y: number;
  w: number;
  h: number;
  color: 'red' | 'black' | 'green';
}

export interface Spot {
  id: string;
  type: Extract<BetType, 'split' | 'street' | 'corner' | 'line'>;
  numbers: number[];
  /** ドット中心の座標 */
  x: number;
  y: number;
}

export interface OutsideBet {
  id: string;
  type: Extract<
    BetType,
    'dozen' | 'column' | 'red' | 'black' | 'even' | 'odd' | 'low' | 'high'
  >;
  numbers: number[];
  label: string;
}

function color(n: number): 'red' | 'black' | 'green' {
  if (n === 0) return 'green';
  return RED_NUMBERS.has(n) ? 'red' : 'black';
}

/** 数字セル（0 と 1〜36） */
export function buildCells(): Cell[] {
  const cells: Cell[] = [];
  // 0（縦3マスぶんをまたぐ）
  cells.push({
    id: 'straight-0',
    type: 'straight',
    numbers: [0],
    x: 0,
    y: 0,
    w: ZERO_W,
    h: NUMBERS_H,
    color: 'green',
  });
  for (let vr = 0; vr < GRID_ROWS; vr++) {
    for (let vc = 0; vc < GRID_COLS; vc++) {
      const n = numberAt(vr, vc);
      cells.push({
        id: `straight-${n}`,
        type: 'straight',
        numbers: [n],
        x: GRID_X0 + vc * CELL,
        y: GRID_Y0 + vr * CELL,
        w: CELL,
        h: CELL,
        color: color(n),
      });
    }
  }
  return cells;
}

const cx = (vc: number) => GRID_X0 + vc * CELL + CELL / 2;
const cy = (vr: number) => GRID_Y0 + vr * CELL + CELL / 2;
const edgeX = (vc: number) => GRID_X0 + (vc + 1) * CELL; // vc と vc+1 の境界
const edgeY = (vr: number) => GRID_Y0 + (vr + 1) * CELL; // vr と vr+1 の境界

/** スプリット / ストリート / コーナー / ライン のタップ用スポット */
export function buildSpots(): Spot[] {
  const spots: Spot[] = [];

  // --- スプリット（隣接2数字） ---
  // 横方向（同じ vr で vc と vc+1）
  for (let vr = 0; vr < GRID_ROWS; vr++) {
    for (let vc = 0; vc < GRID_COLS - 1; vc++) {
      const a = numberAt(vr, vc);
      const b = numberAt(vr, vc + 1);
      spots.push({
        id: `split-${Math.min(a, b)}-${Math.max(a, b)}`,
        type: 'split',
        numbers: [a, b],
        x: edgeX(vc),
        y: cy(vr),
      });
    }
  }
  // 縦方向（同じ vc で vr と vr+1）
  for (let vr = 0; vr < GRID_ROWS - 1; vr++) {
    for (let vc = 0; vc < GRID_COLS; vc++) {
      const a = numberAt(vr, vc);
      const b = numberAt(vr + 1, vc);
      spots.push({
        id: `split-${Math.min(a, b)}-${Math.max(a, b)}`,
        type: 'split',
        numbers: [a, b],
        x: cx(vc),
        y: edgeY(vr),
      });
    }
  }
  // 0 との縦スプリット（0-1, 0-2, 0-3）
  for (let vr = 0; vr < GRID_ROWS; vr++) {
    const n = numberAt(vr, 0);
    spots.push({
      id: `split-0-${n}`,
      type: 'split',
      numbers: [0, n],
      x: GRID_X0,
      y: cy(vr),
    });
  }

  // --- ストリート（縦1列3数字 = 1つの vc） ---
  for (let vc = 0; vc < GRID_COLS; vc++) {
    const numbers = [numberAt(0, vc), numberAt(1, vc), numberAt(2, vc)];
    spots.push({
      id: `street-${vc}`,
      type: 'street',
      numbers,
      x: cx(vc),
      y: GRID_Y0 + NUMBERS_H, // グリッド下端
    });
  }

  // --- コーナー（2x2の4数字） ---
  for (let vr = 0; vr < GRID_ROWS - 1; vr++) {
    for (let vc = 0; vc < GRID_COLS - 1; vc++) {
      const numbers = [
        numberAt(vr, vc),
        numberAt(vr, vc + 1),
        numberAt(vr + 1, vc),
        numberAt(vr + 1, vc + 1),
      ].sort((p, q) => p - q);
      spots.push({
        id: `corner-${numbers[0]}`,
        type: 'corner',
        numbers,
        x: edgeX(vc),
        y: edgeY(vr),
      });
    }
  }

  // --- ライン（隣接2列の6数字） ---
  for (let vc = 0; vc < GRID_COLS - 1; vc++) {
    const numbers = [
      numberAt(0, vc),
      numberAt(1, vc),
      numberAt(2, vc),
      numberAt(0, vc + 1),
      numberAt(1, vc + 1),
      numberAt(2, vc + 1),
    ].sort((p, q) => p - q);
    spots.push({
      id: `line-${Math.min(...numbers)}`,
      type: 'line',
      numbers,
      x: edgeX(vc),
      y: GRID_Y0 + NUMBERS_H, // グリッド下端の列境界
    });
  }

  return spots;
}

/** コラム（縦の見た目行 = 12数字）。UIではグリッド右端の「2:1」。 */
export function buildColumns(): OutsideBet[] {
  const cols: OutsideBet[] = [];
  for (let vr = 0; vr < GRID_ROWS; vr++) {
    const numbers: number[] = [];
    for (let vc = 0; vc < GRID_COLS; vc++) numbers.push(numberAt(vr, vc));
    numbers.sort((a, b) => a - b);
    cols.push({
      id: `column-${vr}`,
      type: 'column',
      numbers,
      label: '2:1',
    });
  }
  return cols;
}

const range = (start: number, end: number): number[] => {
  const out: number[] = [];
  for (let i = start; i <= end; i++) out.push(i);
  return out;
};

/** ダズン */
export const DOZENS: OutsideBet[] = [
  { id: 'dozen-1', type: 'dozen', numbers: range(1, 12), label: '1st 12' },
  { id: 'dozen-2', type: 'dozen', numbers: range(13, 24), label: '2nd 12' },
  { id: 'dozen-3', type: 'dozen', numbers: range(25, 36), label: '3rd 12' },
];

/** イーブンマネー系（赤黒・奇偶・ハイロー） */
export const EVEN_MONEY: OutsideBet[] = [
  { id: 'low', type: 'low', numbers: range(1, 18), label: '1-18' },
  {
    id: 'even',
    type: 'even',
    numbers: range(1, 36).filter((n) => n % 2 === 0),
    label: 'EVEN',
  },
  { id: 'red', type: 'red', numbers: [...RED_NUMBERS].sort((a, b) => a - b), label: 'RED' },
  {
    id: 'black',
    type: 'black',
    numbers: range(1, 36).filter((n) => !RED_NUMBERS.has(n)),
    label: 'BLACK',
  },
  {
    id: 'odd',
    type: 'odd',
    numbers: range(1, 36).filter((n) => n % 2 === 1),
    label: 'ODD',
  },
  { id: 'high', type: 'high', numbers: range(19, 36), label: '19-36' },
];
