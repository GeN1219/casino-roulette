# カジノルーレット（スマホ向け・1人用）

ヨーロピアンルーレット（0〜36 / シングルゼロ）。React + TypeScript + Vite + Tailwind CSS。
外部ゲームライブラリなし・サーバー不要・localStorage のみで完結。

## セットアップ

```bash
npm install
```

## 開発

```bash
npm run dev
```

## テスト（配当計算・盤面データ）

```bash
npm run test
```

## ビルド

```bash
npm run build
```

## 実装の要点

- **公正な抽選**: `crypto.getRandomValues` によるリジェクションサンプリングで 0〜36 を一様抽選（`src/roulette.ts` の `drawWinningNumber`）。結果を先に確定し、その番号にホイールのアニメを合わせて停止する（見た目で決めない）。
- **配当**: ストレート35 / スプリット17 / ストリート11 / コーナー8 / ライン5 / ダズン・コラム2 / イーブンマネー1（`PAYOUT_MULTIPLIER`）。清算は `settleBets`。
- **盤面データ**: `src/board.ts` が全ベットエリアを幾何情報つきで生成（実テーブル配列 `number = 3*vc + (3 - vr)`）。
- **状態管理**: `src/useGameState.ts` は `useReducer` による純粋な状態遷移。残高・履歴・設定は localStorage に永続化（ベットは揮発）。
- **ホイール**: SVG + CSS transform（GPU 合成）。回転角は単調増加＋常時トランジションで、レンダリングタイミングに依存せず確実にアニメする。
- **スマホUI**: 縦持ち2ペイン（上=ホイール固定 / 下=操作＋ベット盤スクロール）。iPhone SE 幅(375px)で横スクロールなし、ベット盤のみ横スクロール可。数字マス64px・タップ判定確保。`touch-action`/`user-select` 調整でダブルタップズーム・誤選択を防止。
- **その他**: 直近20回の色付き履歴、統計（赤黒・奇偶・ホット/コールド）、当たりカウントアップ演出、ミュート既定ON、アニメ簡略モード、残高0リセットダイアログ。

## ディレクトリ

```
src/
  types.ts            型定義（ベット種・盤面・永続化）
  roulette.ts         配色・配当・抽選・清算のコアロジック
  board.ts            ベット盤レイアウト生成
  roulette.test.ts    ユニットテスト（32件）
  useGameState.ts     ゲーム状態（useReducer）
  lib/                sound / storage / stats / useLongPress
  components/         Wheel / BettingBoard / BetCell / BetChip / Controls / History / Stats / ResultOverlay
  App.tsx
```
