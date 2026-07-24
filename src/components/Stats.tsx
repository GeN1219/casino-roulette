import { memo, useMemo } from 'react';
import type { SpinResult } from '../types';
import { computeStats } from '../lib/stats';
import { colorForNumber } from '../roulette';

const chipBg: Record<string, string> = {
  red: '#d1122b',
  black: '#1b1b1b',
  green: '#0b8a3a',
};

function NumberChip({ n }: { n: number }) {
  return (
    <span
      className="flex h-6 min-w-6 items-center justify-center rounded-full border border-white/25 px-1 text-[11px] font-bold text-white"
      style={{ background: chipBg[colorForNumber(n)] }}
    >
      {n}
    </span>
  );
}

function Bar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="mb-0.5 flex justify-between text-[11px] text-white/70">
        <span>{label}</span>
        <span>
          {value}
          <span className="text-white/40"> ({pct}%)</span>
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

function Stats({ history }: { history: SpinResult[] }) {
  const s = useMemo(() => computeStats(history), [history]);
  const rbTotal = s.red + s.black + s.green;
  const eoTotal = s.even + s.odd;

  return (
    <div className="grid grid-cols-2 gap-3 px-3 py-2">
      <div className="space-y-2">
        <Bar label="赤" value={s.red} total={rbTotal} color="#d1122b" />
        <Bar label="黒" value={s.black} total={rbTotal} color="#4b5563" />
        <Bar label="偶数" value={s.even} total={eoTotal} color="#2563eb" />
        <Bar label="奇数" value={s.odd} total={eoTotal} color="#d97706" />
      </div>
      <div className="space-y-2">
        <div>
          <div className="mb-1 text-[11px] font-semibold text-white/60">ホット</div>
          <div className="flex gap-1">
            {s.hot.length ? s.hot.map((n) => <NumberChip key={`h${n}`} n={n} />) : <span className="text-[11px] text-white/30">—</span>}
          </div>
        </div>
        <div>
          <div className="mb-1 text-[11px] font-semibold text-white/60">コールド</div>
          <div className="flex gap-1">
            {s.cold.length ? s.cold.map((n) => <NumberChip key={`c${n}`} n={n} />) : <span className="text-[11px] text-white/30">—</span>}
          </div>
        </div>
        <div className="text-[11px] text-white/40">総スピン: {s.total}</div>
      </div>
    </div>
  );
}

export default memo(Stats);
