import { memo } from 'react';

interface BetChipProps {
  amount: number;
  size?: number;
}

/** ベット額を示す小さなチップ表示 */
function BetChip({ amount, size = 26 }: BetChipProps) {
  return (
    <span
      className="pointer-events-none absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-bold text-white shadow-md ring-2 ring-white/70"
      style={{
        width: size,
        height: size,
        fontSize: amount >= 1000 ? 9 : 11,
        background: 'radial-gradient(circle at 30% 30%, #f43f5e, #b91c1c)',
      }}
    >
      {amount >= 1000 ? `${Math.floor(amount / 1000)}k` : amount}
    </span>
  );
}

export default memo(BetChip);
