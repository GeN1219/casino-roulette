import { memo } from 'react';
import { useLongPress } from '../lib/useLongPress';
import BetChip from './BetChip';

interface BetCellProps {
  amount: number;
  highlight: boolean;
  dim: boolean;
  onTap: () => void;
  onLongPress: () => void;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  chipSize?: number;
  ariaLabel: string;
}

/** タップ=加算 / ロングタップ=取消 を持つベット領域。 */
function BetCell({
  amount,
  highlight,
  dim,
  onTap,
  onLongPress,
  className = '',
  style,
  children,
  chipSize,
  ariaLabel,
}: BetCellProps) {
  const handlers = useLongPress({ onTap, onLongPress });
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      className={`no-touch-callout absolute flex items-center justify-center overflow-visible transition-[filter,box-shadow] ${className} ${
        highlight ? 'ring-2 ring-yellow-300 z-20' : ''
      }`}
      style={{
        ...style,
        filter: dim ? 'brightness(0.45) saturate(0.7)' : undefined,
      }}
      {...handlers}
    >
      {children}
      {amount > 0 && <BetChip amount={amount} size={chipSize} />}
    </button>
  );
}

export default memo(BetCell);
