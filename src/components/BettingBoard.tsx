import { memo, useMemo } from 'react';
import type { Bet } from '../types';
import type { BetTarget } from '../useGameState';
import {
  buildCells,
  buildSpots,
  buildColumns,
  DOZENS,
  EVEN_MONEY,
  CELL,
  GRID_X0,
  GRID_COLS,
  NUMBERS_W,
  NUMBERS_H,
} from '../board';
import BetCell from './BetCell';

interface BettingBoardProps {
  bets: Record<string, Bet>;
  disabled: boolean;
  highlightNumber: number | null;
  onPlace: (t: BetTarget) => void;
  onRemove: (id: string) => void;
}

const COL_W = 46;
const GRID_W = GRID_COLS * CELL; // 672
const DOZENS_Y = NUMBERS_H + 18;
const DOZEN_H = 44;
const EVEN_Y = DOZENS_Y + DOZEN_H + 6;
const EVEN_H = 44;
const TOTAL_W = NUMBERS_W + COL_W;
const TOTAL_H = EVEN_Y + EVEN_H + 8;

const cellBg: Record<string, string> = {
  red: '#d1122b',
  black: '#1b1b1b',
  green: '#0b8a3a',
};

function BettingBoard({
  bets,
  disabled,
  highlightNumber,
  onPlace,
  onRemove,
}: BettingBoardProps) {
  const cells = useMemo(() => buildCells(), []);
  const spots = useMemo(() => buildSpots(), []);
  const columns = useMemo(() => buildColumns(), []);

  const amt = (id: string) => bets[id]?.amount ?? 0;
  const hit = (numbers: number[]) =>
    highlightNumber != null && numbers.includes(highlightNumber);

  const place = (t: BetTarget) => {
    if (disabled) return;
    onPlace(t);
  };
  const remove = (id: string) => {
    if (disabled) return;
    onRemove(id);
  };

  return (
    <div className="bet-scroll overflow-x-auto overflow-y-hidden pb-1">
      <div className="relative mx-auto" style={{ width: TOTAL_W, height: TOTAL_H }}>
        {/* 数字セル（0〜36） */}
        {cells.map((c) => {
          const n = c.numbers[0];
          return (
            <BetCell
              key={c.id}
              ariaLabel={`ストレート ${n}`}
              amount={amt(c.id)}
              highlight={hit(c.numbers)}
              dim={false}
              onTap={() => place({ id: c.id, type: 'straight', numbers: c.numbers })}
              onLongPress={() => remove(c.id)}
              className="rounded-[3px] border border-white/25 text-white font-bold"
              style={{
                left: c.x,
                top: c.y,
                width: c.w,
                height: c.h,
                background: cellBg[c.color],
                fontSize: 18,
              }}
            >
              <span className="pointer-events-none">{n}</span>
            </BetCell>
          );
        })}

        {/* コラム（2:1）: グリッド右端 */}
        {columns.map((col, i) => (
          <BetCell
            key={col.id}
            ariaLabel={`コラム ${i + 1} 2対1`}
            amount={amt(col.id)}
            highlight={hit(col.numbers)}
            dim={false}
            onTap={() => place({ id: col.id, type: 'column', numbers: col.numbers })}
            onLongPress={() => remove(col.id)}
            className="rounded-[3px] border border-white/30 bg-emerald-800/70 text-white text-xs font-bold"
            style={{ left: NUMBERS_W, top: i * CELL, width: COL_W, height: CELL }}
          >
            <span className="pointer-events-none">2:1</span>
          </BetCell>
        ))}

        {/* ダズン */}
        {DOZENS.map((d, i) => (
          <BetCell
            key={d.id}
            ariaLabel={`ダズン ${d.label}`}
            amount={amt(d.id)}
            highlight={hit(d.numbers)}
            dim={false}
            onTap={() => place({ id: d.id, type: 'dozen', numbers: d.numbers })}
            onLongPress={() => remove(d.id)}
            className="rounded-[3px] border border-white/30 bg-emerald-900/70 text-white text-sm font-bold"
            style={{ left: GRID_X0 + i * (GRID_W / 3), top: DOZENS_Y, width: GRID_W / 3, height: DOZEN_H }}
          >
            <span className="pointer-events-none">{d.label}</span>
          </BetCell>
        ))}

        {/* イーブンマネー（1-18 / EVEN / RED / BLACK / ODD / 19-36） */}
        {EVEN_MONEY.map((e, i) => {
          const isColorBet = e.type === 'red' || e.type === 'black';
          const bg =
            e.type === 'red'
              ? '#d1122b'
              : e.type === 'black'
                ? '#1b1b1b'
                : 'rgba(6,74,40,0.7)';
          return (
            <BetCell
              key={e.id}
              ariaLabel={e.label}
              amount={amt(e.id)}
              highlight={hit(e.numbers)}
              dim={false}
              onTap={() =>
                place({ id: e.id, type: e.type, numbers: e.numbers })
              }
              onLongPress={() => remove(e.id)}
              className="rounded-[3px] border border-white/30 text-white text-xs font-bold"
              style={{
                left: GRID_X0 + i * (GRID_W / 6),
                top: EVEN_Y,
                width: GRID_W / 6,
                height: EVEN_H,
                background: bg,
              }}
            >
              <span className="pointer-events-none">
                {isColorBet ? (
                  <span
                    className="inline-block h-4 w-4 rotate-45 rounded-[2px] border border-white/60"
                    style={{ background: e.type === 'red' ? '#ef4444' : '#000' }}
                  />
                ) : (
                  e.label
                )}
              </span>
            </BetCell>
          );
        })}

        {/* スプリット/ストリート/コーナー/ライン のスポット（ドット） */}
        {spots.map((s) => {
          const a = amt(s.id);
          return (
            <BetCell
              key={s.id}
              ariaLabel={`${s.type} ${s.numbers.join(',')}`}
              amount={a}
              highlight={hit(s.numbers) && a > 0}
              dim={false}
              chipSize={20}
              onTap={() => place({ id: s.id, type: s.type, numbers: s.numbers })}
              onLongPress={() => remove(s.id)}
              className="rounded-full"
              style={{
                left: s.x - 13,
                top: s.y - 13,
                width: 26,
                height: 26,
              }}
            >
              <span
                className="pointer-events-none block rounded-full"
                style={{
                  width: a > 0 ? 0 : 9,
                  height: a > 0 ? 0 : 9,
                  background: 'rgba(255,255,255,0.28)',
                  boxShadow: '0 0 0 1px rgba(255,255,255,0.15)',
                }}
              />
            </BetCell>
          );
        })}
      </div>
    </div>
  );
}

export default memo(BettingBoard);
