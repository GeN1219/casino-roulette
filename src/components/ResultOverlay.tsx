import { memo, useEffect, useRef, useState } from 'react';
import type { SpinResult } from '../types';
import type { SettlementResult } from '../roulette';

const chipBg: Record<string, string> = {
  red: '#d1122b',
  black: '#1b1b1b',
  green: '#0b8a3a',
};

interface ResultOverlayProps {
  result: SpinResult | null;
  settlement: SettlementResult | null;
  reducedMotion: boolean;
  onDismiss: () => void;
}

/**
 * 当たり額のカウントアップ。
 * RAF はバックグラウンドタブで停止するため、duration 経過後に必ず
 * 最終値へスナップするフォールバックタイマーを併用する（値の正確性を保証）。
 */
function useCountUp(target: number, active: boolean, reducedMotion: boolean) {
  const [value, setValue] = useState(0);
  const rafRef = useRef<number | null>(null);
  useEffect(() => {
    if (!active) {
      setValue(0);
      return;
    }
    if (reducedMotion || target <= 0) {
      setValue(target);
      return;
    }
    const duration = 900;
    const start = performance.now();
    let done = false;
    const step = () => {
      if (done) return;
      const t = Math.min(1, (performance.now() - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    // RAF が走らない環境でも最終値を保証
    const fallback = window.setTimeout(() => {
      done = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setValue(target);
    }, duration + 150);
    return () => {
      done = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.clearTimeout(fallback);
    };
  }, [target, active, reducedMotion]);
  return value;
}

function ResultOverlay({ result, settlement, reducedMotion, onDismiss }: ResultOverlayProps) {
  const active = !!result && !!settlement;
  const won = !!settlement && settlement.net > 0;
  const payout = settlement?.totalReturn ?? 0;
  const count = useCountUp(payout, active && won, reducedMotion);

  // 自動で消える（当たりは長め、ハズレは控えめに短く）
  useEffect(() => {
    if (!active) return;
    const ms = won ? 2600 : 1400;
    const t = window.setTimeout(onDismiss, ms);
    return () => window.clearTimeout(t);
  }, [active, won, onDismiss]);

  if (!active || !result || !settlement) return null;

  return (
    <button
      type="button"
      onClick={onDismiss}
      className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-black/45 backdrop-blur-[1px]"
      aria-label="結果を閉じる"
    >
      <div
        className={`flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/40 text-2xl font-extrabold text-white shadow-xl ${
          reducedMotion ? '' : 'animate-pop-in'
        }`}
        style={{ background: chipBg[result.color] }}
      >
        {result.number}
      </div>

      {won ? (
        <div className={`text-center ${reducedMotion ? '' : 'animate-fade-up'}`}>
          <div className="text-sm font-semibold uppercase tracking-widest text-yellow-300">
            WIN
          </div>
          <div className="text-4xl font-extrabold tabular-nums text-yellow-300 drop-shadow">
            +{count}
          </div>
          <div className="mt-0.5 text-xs text-white/70">
            純利益 {settlement.net >= 0 ? '+' : ''}
            {settlement.net}
          </div>
        </div>
      ) : (
        <div className="text-center">
          <div className="text-sm font-medium text-white/70">
            {settlement.totalStake > 0 ? 'ハズレ' : ''}
          </div>
          {settlement.totalStake > 0 && (
            <div className="text-lg font-semibold text-white/60">−{settlement.totalStake}</div>
          )}
        </div>
      )}
      <div className="text-[11px] text-white/40">タップで閉じる</div>
    </button>
  );
}

export default memo(ResultOverlay);
