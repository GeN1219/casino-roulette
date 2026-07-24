import type { PersistedState } from '../types';

const KEY = 'casino-roulette-state-v1';

export const DEFAULT_STATE: PersistedState = {
  balance: 1000,
  history: [],
  muted: true, // ミュートはデフォルトON
  reducedMotion: false,
  chip: 5,
};

export function loadState(): PersistedState {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_STATE };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      balance: typeof parsed.balance === 'number' ? parsed.balance : DEFAULT_STATE.balance,
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 200) : [],
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : true,
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : false,
      chip: ([1, 5, 25, 100] as const).includes(parsed.chip as any)
        ? (parsed.chip as PersistedState['chip'])
        : DEFAULT_STATE.chip,
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveState(state: PersistedState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // 容量オーバー等は無視
  }
}
