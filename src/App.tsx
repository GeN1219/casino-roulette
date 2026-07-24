import { useCallback, useEffect } from 'react';
import { useGameState, type BetTarget } from './useGameState';
import { sound } from './lib/sound';
import Wheel from './components/Wheel';
import BettingBoard from './components/BettingBoard';
import Controls from './components/Controls';
import History from './components/History';
import Stats from './components/Stats';
import ResultOverlay from './components/ResultOverlay';

function Toggle({
  active,
  onClick,
  labelOn,
  labelOff,
  ariaLabel,
}: {
  active: boolean;
  onClick: () => void;
  labelOn: string;
  labelOff: string;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-pressed={active}
      className={`no-touch-callout h-8 rounded-full px-2.5 text-[11px] font-semibold transition-colors ${
        active ? 'bg-yellow-400 text-black' : 'bg-white/10 text-white/70'
      }`}
    >
      {active ? labelOn : labelOff}
    </button>
  );
}

export default function App() {
  const game = useGameState();
  const { state } = game;
  const spinning = state.phase === 'spinning';
  const { hasBets, hasPrevBets } = game;

  // 効果音: 結果が出たら勝敗音
  const lastResultKey = state.lastResult
    ? `${state.lastResult.number}-${state.lastSettlement?.totalReturn}`
    : null;
  useEffect(() => {
    if (!state.lastResult || !state.lastSettlement) return;
    if (state.lastSettlement.net > 0) sound.win(state.muted);
    else if (state.lastSettlement.totalStake > 0) sound.lose(state.muted);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastResultKey]);

  const onPlace = useCallback(
    (t: BetTarget) => {
      sound.chip(state.muted);
      game.placeBet(t);
    },
    [game, state.muted],
  );

  const onSpin = useCallback(() => {
    sound.spin(state.muted);
    game.startSpin();
  }, [game, state.muted]);

  const broke =
    state.balance <= 0 && game.totalStake <= 0 && state.phase === 'idle' && !hasBets;

  return (
    <div className="mx-auto flex h-[100dvh] max-w-md flex-col overflow-hidden bg-felt-dark">
      {/* ヘッダー */}
      <header className="flex items-center justify-between gap-2 border-b border-white/10 bg-black/30 px-3 py-2">
        <div>
          <div className="text-[10px] uppercase tracking-wide text-white/40">残高</div>
          <div className="text-xl font-extrabold tabular-nums text-yellow-300">
            {state.balance}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Toggle
            active={!state.muted}
            onClick={game.toggleMute}
            labelOn="🔊 音"
            labelOff="🔇 消"
            ariaLabel="ミュート切替"
          />
          <Toggle
            active={state.reducedMotion}
            onClick={game.toggleReducedMotion}
            labelOn="⚡ 簡略"
            labelOff="✨ 通常"
            ariaLabel="アニメ簡略モード切替"
          />
        </div>
      </header>

      {/* 上部ペイン: ホイール（固定） */}
      <div className="relative shrink-0 border-b border-white/10 bg-felt-dark">
        <div className="flex items-center justify-center py-3">
          <Wheel
            pendingNumber={state.pendingNumber}
            spinning={spinning}
            reducedMotion={state.reducedMotion}
            onSettled={game.finishSpin}
          />
        </div>
        <History history={state.history} />
        <ResultOverlay
          result={state.lastResult}
          settlement={state.lastSettlement}
          reducedMotion={state.reducedMotion}
          onDismiss={game.dismissResult}
        />
      </div>

      {/* 下部ペイン: 操作＋ベット盤＋統計（縦スクロール） */}
      <main className="flex-1 overflow-y-auto overscroll-contain bg-felt-dark pb-4">
        <Controls
          chip={state.chip}
          totalStake={game.totalStake}
          canSpin={game.canSpin}
          spinning={spinning}
          hasBets={hasBets}
          hasPrevBets={hasPrevBets}
          onChip={game.setChip}
          onClear={game.clearBets}
          onRebet={game.rebet}
          onDouble={game.doubleBets}
          onSpin={onSpin}
        />

        <div className="mt-3 px-2">
          <BettingBoard
            bets={state.bets}
            disabled={spinning}
            highlightNumber={state.lastResult?.number ?? null}
            onPlace={onPlace}
            onRemove={game.removeBet}
          />
          <p className="px-1 pt-1 text-[10px] text-white/35">
            タップでチップを置く・ロングタップで取り消し。盤は横スクロールできます。
          </p>
        </div>

        <div className="mt-2 border-t border-white/10 pt-1">
          <div className="px-3 pt-1 text-[11px] font-semibold uppercase tracking-wide text-white/50">
            統計
          </div>
          <Stats history={state.history} />
        </div>
      </main>

      {/* 残高0のダイアログ */}
      {broke && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-6">
          <div className="w-full max-w-xs rounded-2xl border border-white/15 bg-felt p-5 text-center shadow-2xl">
            <div className="text-lg font-bold text-white">残高が0になりました</div>
            <p className="mt-1 text-sm text-white/70">もう一度チャレンジしますか？</p>
            <button
              type="button"
              onClick={game.resetBalance}
              className="mt-4 h-12 w-full rounded-xl bg-gradient-to-b from-yellow-400 to-amber-600 font-extrabold text-black active:from-yellow-500"
            >
              1000 もらってやり直す
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
