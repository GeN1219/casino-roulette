import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { WHEEL_ORDER, colorForNumber } from '../roulette';

interface WheelProps {
  /** スピン中の当選番号。null のときは停止（アイドル）。 */
  pendingNumber: number | null;
  spinning: boolean;
  reducedMotion: boolean;
  /** アニメ完了（＝結果確定タイミング）で呼ぶ */
  onSettled: () => void;
}

const SIZE = 260;
const R = SIZE / 2;
const N = WHEEL_ORDER.length; // 37
const SEG = 360 / N;

// 各ポケットの中心角（12時=上を基準に時計回り、index順に配置）
const angleForIndex = (i: number) => i * SEG;

const colorHex: Record<string, string> = {
  red: '#d1122b',
  black: '#1b1b1b',
  green: '#0b8a3a',
};

/** 扇形パス（中心からの sector） */
function sectorPath(index: number): string {
  const a0 = (angleForIndex(index) - SEG / 2 - 90) * (Math.PI / 180);
  const a1 = (angleForIndex(index) + SEG / 2 - 90) * (Math.PI / 180);
  const x0 = R + R * Math.cos(a0);
  const y0 = R + R * Math.sin(a0);
  const x1 = R + R * Math.cos(a1);
  const y1 = R + R * Math.sin(a1);
  return `M ${R} ${R} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${R} ${R} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
}

function Wheel({ pendingNumber, spinning, reducedMotion, onSettled }: WheelProps) {
  // 回転角は単調増加。トランジションは常時有効なので、値が変わると自然にアニメする。
  const [rotation, setRotation] = useState(0);
  const rotationRef = useRef(0);
  const settledCb = useRef(onSettled);
  settledCb.current = onSettled;
  const duration = reducedMotion ? 450 : 4200;

  const segments = useMemo(
    () =>
      WHEEL_ORDER.map((num, i) => ({
        num,
        i,
        path: sectorPath(i),
        fill: colorHex[colorForNumber(num)],
        labelAngle: (angleForIndex(i) - 90) * (Math.PI / 180),
      })),
    [],
  );

  useEffect(() => {
    if (!spinning || pendingNumber == null) return;

    const targetIndex = WHEEL_ORDER.indexOf(pendingNumber);
    const base = rotationRef.current;
    const current = ((base % 360) + 360) % 360;
    const desired = (360 - angleForIndex(targetIndex)) % 360; // 目標を上(ポインタ)へ
    let delta = desired - current;
    if (delta < 0) delta += 360;

    const turns = reducedMotion ? 1 : 5;
    const finalRotation = base + turns * 360 + delta;
    rotationRef.current = finalRotation;
    setRotation(finalRotation); // トランジションが補間 → 回転アニメ

    const timer = window.setTimeout(() => settledCb.current(), duration + 80);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinning, pendingNumber, reducedMotion]);

  return (
    <div className="relative flex items-center justify-center" style={{ width: SIZE, height: SIZE }}>
      {/* ポインタ（上・12時） */}
      <div className="absolute left-1/2 -translate-x-1/2 z-20" style={{ top: -2 }} aria-hidden>
        <div
          style={{
            width: 0,
            height: 0,
            borderLeft: '9px solid transparent',
            borderRight: '9px solid transparent',
            borderTop: '16px solid #fbbf24',
            filter: 'drop-shadow(0 1px 1px rgba(0,0,0,.5))',
          }}
        />
      </div>

      {/* 外周リング */}
      <div
        className="absolute inset-0 rounded-full"
        style={{
          boxShadow:
            'inset 0 0 0 6px #6b4a1f, inset 0 0 0 10px #b8860b, 0 6px 20px rgba(0,0,0,.5)',
          background: '#3b2607',
        }}
        aria-hidden
      />

      <svg
        className="wheel-spin"
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label="ルーレットホイール"
        style={{
          transform: `rotate(${rotation}deg)`,
          transition: `transform ${duration}ms cubic-bezier(0.17, 0.67, 0.12, 0.99)`,
        }}
      >
        <g>
          {segments.map((s) => (
            <path key={s.i} d={s.path} fill={s.fill} />
          ))}
          {segments.map((s) => {
            const a = (angleForIndex(s.i) - SEG / 2 - 90) * (Math.PI / 180);
            return (
              <line
                key={`l-${s.i}`}
                x1={R}
                y1={R}
                x2={R + R * Math.cos(a)}
                y2={R + R * Math.sin(a)}
                stroke="rgba(255,255,255,0.12)"
                strokeWidth={0.5}
              />
            );
          })}
          {segments.map((s) => {
            const lr = R - 14;
            const x = R + lr * Math.cos(s.labelAngle);
            const y = R + lr * Math.sin(s.labelAngle);
            return (
              <text
                key={`t-${s.i}`}
                x={x}
                y={y}
                fill="#fff"
                fontSize="8"
                fontWeight="700"
                textAnchor="middle"
                dominantBaseline="central"
                transform={`rotate(${angleForIndex(s.i)} ${x} ${y})`}
              >
                {s.num}
              </text>
            );
          })}
        </g>
        <circle cx={R} cy={R} r={34} fill="#2a1c06" stroke="#b8860b" strokeWidth={2} />
        <circle cx={R} cy={R} r={10} fill="#b8860b" />
      </svg>
    </div>
  );
}

export default memo(Wheel);
