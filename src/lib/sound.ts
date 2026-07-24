/**
 * 効果音（任意）。外部アセットは使わず WebAudio で簡易生成する。
 * ミュートはデフォルトON（呼び出し側が muted を渡す）。
 */

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  // ユーザー操作後に resume が必要な場合がある
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, durationMs: number, type: OscillatorType, gain = 0.05) {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.value = gain;
  osc.connect(g);
  g.connect(c.destination);
  const now = c.currentTime;
  g.gain.setValueAtTime(gain, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
  osc.start(now);
  osc.stop(now + durationMs / 1000);
}

export const sound = {
  chip(muted: boolean) {
    if (muted) return;
    tone(880, 60, 'triangle', 0.04);
  },
  spin(muted: boolean) {
    if (muted) return;
    tone(220, 220, 'sawtooth', 0.03);
  },
  win(muted: boolean) {
    if (muted) return;
    tone(660, 120, 'sine', 0.06);
    window.setTimeout(() => tone(990, 160, 'sine', 0.06), 120);
  },
  lose(muted: boolean) {
    if (muted) return;
    tone(160, 180, 'sine', 0.03);
  },
};
