import { useCallback, useRef } from 'react';

interface Options {
  onTap: () => void;
  onLongPress: () => void;
  delay?: number;
}

/**
 * タップとロングプレスを区別するハンドラ。
 * ポインタイベントでマウス/タッチ両対応。移動が大きければキャンセル（スクロール意図）。
 */
export function useLongPress({ onTap, onLongPress, delay = 550 }: Options) {
  const timerRef = useRef<number | null>(null);
  const longFiredRef = useRef(false);
  const startRef = useRef<{ x: number; y: number } | null>(null);

  const clear = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      longFiredRef.current = false;
      startRef.current = { x: e.clientX, y: e.clientY };
      clear();
      timerRef.current = window.setTimeout(() => {
        longFiredRef.current = true;
        onLongPress();
      }, delay);
    },
    [clear, delay, onLongPress],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      const s = startRef.current;
      if (!s) return;
      const dx = Math.abs(e.clientX - s.x);
      const dy = Math.abs(e.clientY - s.y);
      if (dx > 10 || dy > 10) clear(); // スクロール等でキャンセル
    },
    [clear],
  );

  const onPointerUp = useCallback(() => {
    clear();
    if (!longFiredRef.current) onTap();
    startRef.current = null;
  }, [clear, onTap]);

  const onPointerLeave = useCallback(() => {
    clear();
    startRef.current = null;
  }, [clear]);

  const onContextMenu = useCallback((e: React.MouseEvent) => {
    // ロングプレス時のコンテキストメニューを抑制
    e.preventDefault();
  }, []);

  return { onPointerDown, onPointerMove, onPointerUp, onPointerLeave, onContextMenu };
}
