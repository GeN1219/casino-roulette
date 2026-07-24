import { memo } from 'react';
import type { SpinResult } from '../types';

const chipBg: Record<string, string> = {
  red: '#d1122b',
  black: '#1b1b1b',
  green: '#0b8a3a',
};

/** 直近20回の出目履歴（色付きチップで横並び） */
function History({ history }: { history: SpinResult[] }) {
  const recent = history.slice(0, 20);
  return (
    <div className="px-3 py-2">
      <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-white/50">
        履歴（直近20）
      </div>
      {recent.length === 0 ? (
        <div className="text-xs text-white/40">まだ結果がありません</div>
      ) : (
        <div className="flex gap-1 overflow-x-auto bet-scroll pb-1">
          {recent.map((r, i) => (
            <span
              key={`${r.number}-${i}`}
              className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full border border-white/25 px-1 text-xs font-bold text-white"
              style={{ background: chipBg[r.color] }}
            >
              {r.number}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default memo(History);
