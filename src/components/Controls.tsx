import { memo } from 'react';
import type { ChipValue } from '../types';

const CHIPS: ChipValue[] = [1, 5, 25, 100];

const chipColor: Record<ChipValue, string> = {
  1: 'linear-gradient(135deg,#e5e7eb,#9ca3af)',
  5: 'linear-gradient(135deg,#f87171,#b91c1c)',
  25: 'linear-gradient(135deg,#34d399,#047857)',
  100: 'linear-gradient(135deg,#1f2937,#000)',
};

interface ControlsProps {
  chip: ChipValue;
  totalStake: number;
  canSpin: boolean;
  spinning: boolean;
  hasBets: boolean;
  hasPrevBets: boolean;
  onChip: (c: ChipValue) => void;
  onClear: () => void;
  onRebet: () => void;
  onDouble: () => void;
  onSpin: () => void;
}

function ActionButton({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="no-touch-callout h-11 flex-1 rounded-lg border border-white/15 bg-white/10 text-xs font-semibold text-white active:bg-white/20 disabled:opacity-35"
    >
      {label}
    </button>
  );
}

function Controls({
  chip,
  totalStake,
  canSpin,
  spinning,
  hasBets,
  hasPrevBets,
  onChip,
  onClear,
  onRebet,
  onDouble,
  onSpin,
}: ControlsProps) {
  return (
    <div className="space-y-2 px-3 pt-2">
      {/* チップ選択 */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-2">
          {CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onChip(c)}
              aria-label={`チップ ${c}`}
              aria-pressed={chip === c}
              className={`no-touch-callout flex h-11 w-11 items-center justify-center rounded-full text-xs font-bold text-white shadow-md transition-transform ${
                chip === c ? 'scale-110 ring-2 ring-yellow-300' : 'ring-1 ring-white/30'
              }`}
              style={{ background: chipColor[c] }}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase text-white/40">ベット中</div>
          <div className="text-lg font-bold tabular-nums text-yellow-300">{totalStake}</div>
        </div>
      </div>

      {/* アクション */}
      <div className="flex gap-2">
        <ActionButton label="クリア" onClick={onClear} disabled={spinning || !hasBets} />
        <ActionButton label="Rebet" onClick={onRebet} disabled={spinning || !hasPrevBets} />
        <ActionButton label="Double" onClick={onDouble} disabled={spinning || !hasBets} />
      </div>

      {/* スピン */}
      <button
        type="button"
        onClick={onSpin}
        disabled={!canSpin}
        className="no-touch-callout h-14 w-full rounded-xl bg-gradient-to-b from-yellow-400 to-amber-600 text-lg font-extrabold text-black shadow-lg active:from-yellow-500 active:to-amber-700 disabled:from-gray-600 disabled:to-gray-700 disabled:text-white/50"
      >
        {spinning ? 'スピン中…' : 'SPIN'}
      </button>
    </div>
  );
}

export default memo(Controls);
