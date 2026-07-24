// ルーレットの型定義

/** 出目の色 */
export type PocketColor = 'red' | 'black' | 'green';

/** ベットの種類 */
export type BetType =
  // インサイドベット
  | 'straight' // ストレート（単一数字）35:1
  | 'split' // スプリット（隣接2数字）17:1
  | 'street' // ストリート（横1列3数字）11:1
  | 'corner' // コーナー（4数字）8:1
  | 'line' // ライン（2列6数字）5:1
  // アウトサイドベット
  | 'dozen' // ダズン（12数字）2:1
  | 'column' // コラム（12数字）2:1
  | 'red' // 赤 1:1
  | 'black' // 黒 1:1
  | 'even' // 偶数 1:1
  | 'odd' // 奇数 1:1
  | 'low' // ロー（1-18）1:1
  | 'high'; // ハイ（19-36）1:1

/**
 * ひとつのベット。
 * `numbers` はそのベットがカバーする出目の集合。
 * これにより配当判定は「出目が numbers に含まれるか」だけで統一的に行える。
 */
export interface Bet {
  /** 一意なベットID（ベットエリアを識別する。同エリアへの再ベットは amount を加算） */
  id: string;
  type: BetType;
  /** カバーする数字（0〜36） */
  numbers: number[];
  /** 賭け金の合計 */
  amount: number;
}

/** スピン結果の履歴エントリ */
export interface SpinResult {
  number: number;
  color: PocketColor;
}

/** ゲームの永続化状態 */
export interface PersistedState {
  balance: number;
  history: SpinResult[];
  muted: boolean;
  reducedMotion: boolean;
  chip: ChipValue;
}

/** 選択できるチップ額 */
export type ChipValue = 1 | 5 | 25 | 100;
