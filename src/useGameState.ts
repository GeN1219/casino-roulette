import { useCallback, useEffect, useMemo, useReducer } from 'react';
import type { Bet, BetType, ChipValue, SpinResult } from './types';
import {
  drawWinningNumber,
  settleBets,
  toSpinResult,
  type SettlementResult,
} from './roulette';
import { DEFAULT_STATE, loadState, saveState } from './lib/storage';

export type Phase = 'idle' | 'spinning';

/** ベットエリアの識別に必要な最小情報 */
export interface BetTarget {
  id: string;
  type: BetType;
  numbers: number[];
}

export interface GameState {
  balance: number;
  bets: Record<string, Bet>;
  /** 直前にスピンしたベット（Rebet用） */
  prevBets: Record<string, Bet>;
  history: SpinResult[];
  chip: ChipValue;
  muted: boolean;
  reducedMotion: boolean;
  phase: Phase;
  /** スピン中の当選番号（アニメの目標）。idle時は null。 */
  pendingNumber: number | null;
  /** 直近の結果（演出・履歴用） */
  lastResult: SpinResult | null;
  lastSettlement: SettlementResult | null;
}

type Action =
  | { kind: 'place'; target: BetTarget }
  | { kind: 'remove'; id: string }
  | { kind: 'clear' }
  | { kind: 'double' }
  | { kind: 'rebet' }
  | { kind: 'startSpin'; winning: number }
  | { kind: 'finishSpin' }
  | { kind: 'dismissResult' }
  | { kind: 'setChip'; chip: ChipValue }
  | { kind: 'toggleMute' }
  | { kind: 'toggleReducedMotion' }
  | { kind: 'resetBalance' };

const sumStake = (bets: Record<string, Bet>): number =>
  Object.values(bets).reduce((s, b) => s + b.amount, 0);

function init(): GameState {
  const persisted = loadState();
  return {
    balance: persisted.balance,
    bets: {},
    prevBets: {},
    history: persisted.history,
    chip: persisted.chip,
    muted: persisted.muted,
    reducedMotion: persisted.reducedMotion,
    phase: 'idle',
    pendingNumber: null,
    lastResult: null,
    lastSettlement: null,
  };
}

/** 純粋なリデューサ（副作用なし・StrictMode二重実行でも安全） */
function reducer(state: GameState, action: Action): GameState {
  switch (action.kind) {
    case 'place': {
      if (state.phase === 'spinning') return state;
      if (state.balance < state.chip) return state; // 残高不足
      const { target } = action;
      const existing = state.bets[target.id];
      return {
        ...state,
        balance: state.balance - state.chip,
        bets: {
          ...state.bets,
          [target.id]: {
            id: target.id,
            type: target.type,
            numbers: target.numbers,
            amount: (existing?.amount ?? 0) + state.chip,
          },
        },
      };
    }
    case 'remove': {
      if (state.phase === 'spinning') return state;
      const b = state.bets[action.id];
      if (!b) return state;
      const nextBets = { ...state.bets };
      delete nextBets[action.id];
      return { ...state, balance: state.balance + b.amount, bets: nextBets };
    }
    case 'clear': {
      if (state.phase === 'spinning') return state;
      const refund = sumStake(state.bets);
      if (refund === 0) return state;
      return { ...state, balance: state.balance + refund, bets: {} };
    }
    case 'double': {
      if (state.phase === 'spinning') return state;
      const stake = sumStake(state.bets);
      if (stake === 0 || state.balance < stake) return state;
      const nextBets: Record<string, Bet> = {};
      for (const [id, b] of Object.entries(state.bets)) {
        nextBets[id] = { ...b, amount: b.amount * 2 };
      }
      return { ...state, balance: state.balance - stake, bets: nextBets };
    }
    case 'rebet': {
      if (state.phase === 'spinning') return state;
      const stake = sumStake(state.prevBets);
      if (stake === 0 || state.balance < stake) return state;
      const nextBets = { ...state.bets };
      for (const [id, b] of Object.entries(state.prevBets)) {
        const existing = nextBets[id];
        nextBets[id] = { ...b, amount: (existing?.amount ?? 0) + b.amount };
      }
      return { ...state, balance: state.balance - stake, bets: nextBets };
    }
    case 'startSpin': {
      if (state.phase === 'spinning') return state;
      if (sumStake(state.bets) <= 0) return state;
      return { ...state, phase: 'spinning', pendingNumber: action.winning };
    }
    case 'finishSpin': {
      if (state.phase !== 'spinning' || state.pendingNumber == null) return state;
      const winning = state.pendingNumber;
      const settlement = settleBets(Object.values(state.bets), winning);
      const result = toSpinResult(winning);
      return {
        ...state,
        balance: state.balance + settlement.totalReturn,
        prevBets: state.bets,
        bets: {},
        history: [result, ...state.history].slice(0, 200),
        phase: 'idle',
        pendingNumber: null,
        lastResult: result,
        lastSettlement: settlement,
      };
    }
    case 'dismissResult':
      return { ...state, lastResult: null, lastSettlement: null };
    case 'setChip':
      return { ...state, chip: action.chip };
    case 'toggleMute':
      return { ...state, muted: !state.muted };
    case 'toggleReducedMotion':
      return { ...state, reducedMotion: !state.reducedMotion };
    case 'resetBalance':
      return {
        ...state,
        balance: DEFAULT_STATE.balance,
        bets: {},
        prevBets: {},
      };
    default:
      return state;
  }
}

export interface GameApi {
  state: GameState;
  totalStake: number;
  canSpin: boolean;
  hasBets: boolean;
  hasPrevBets: boolean;
  placeBet: (t: BetTarget) => void;
  removeBet: (id: string) => void;
  clearBets: () => void;
  doubleBets: () => void;
  rebet: () => void;
  startSpin: () => void;
  finishSpin: () => void;
  dismissResult: () => void;
  setChip: (c: ChipValue) => void;
  toggleMute: () => void;
  toggleReducedMotion: () => void;
  resetBalance: () => void;
}

export function useGameState(): GameApi {
  const [state, dispatch] = useReducer(reducer, undefined, init);

  // 永続化（ベットは揮発。残高・履歴・設定のみ保存）
  useEffect(() => {
    saveState({
      balance: state.balance,
      history: state.history.slice(0, 50),
      muted: state.muted,
      reducedMotion: state.reducedMotion,
      chip: state.chip,
    });
  }, [state.balance, state.history, state.muted, state.reducedMotion, state.chip]);

  const placeBet = useCallback((t: BetTarget) => dispatch({ kind: 'place', target: t }), []);
  const removeBet = useCallback((id: string) => dispatch({ kind: 'remove', id }), []);
  const clearBets = useCallback(() => dispatch({ kind: 'clear' }), []);
  const doubleBets = useCallback(() => dispatch({ kind: 'double' }), []);
  const rebet = useCallback(() => dispatch({ kind: 'rebet' }), []);
  const startSpin = useCallback(
    () => dispatch({ kind: 'startSpin', winning: drawWinningNumber() }),
    [],
  );
  const finishSpin = useCallback(() => dispatch({ kind: 'finishSpin' }), []);
  const dismissResult = useCallback(() => dispatch({ kind: 'dismissResult' }), []);
  const setChip = useCallback((c: ChipValue) => dispatch({ kind: 'setChip', chip: c }), []);
  const toggleMute = useCallback(() => dispatch({ kind: 'toggleMute' }), []);
  const toggleReducedMotion = useCallback(
    () => dispatch({ kind: 'toggleReducedMotion' }),
    [],
  );
  const resetBalance = useCallback(() => dispatch({ kind: 'resetBalance' }), []);

  const totalStake = useMemo(() => sumStake(state.bets), [state.bets]);
  const hasBets = Object.keys(state.bets).length > 0;
  const hasPrevBets = Object.keys(state.prevBets).length > 0;
  const canSpin = state.phase === 'idle' && totalStake > 0;

  return {
    state,
    totalStake,
    canSpin,
    hasBets,
    hasPrevBets,
    placeBet,
    removeBet,
    clearBets,
    doubleBets,
    rebet,
    startSpin,
    finishSpin,
    dismissResult,
    setChip,
    toggleMute,
    toggleReducedMotion,
    resetBalance,
  };
}
