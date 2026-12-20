import type { Rate } from "../types/contract";

/** 协调方选定：自动播放每个停点停留 1.5 秒。 */
export const STOP_DWELL_MS = 1500;

export interface ClockAnchor {
  nowMs: number;
  playheadMs: number;
  rate: Rate;
}

export function nextStepStop(stops: readonly number[], playheadMs: number): number {
  return stops.find((value) => value > playheadMs) ?? playheadMs;
}

export function settlePlayhead(
  anchor: ClockAnchor,
  nowMs: number,
  maxMs: number,
): number {
  const elapsed = Math.max(0, nowMs - anchor.nowMs);
  const next = anchor.playheadMs + elapsed * anchor.rate;
  return Math.min(maxMs, next);
}

export function createAnchor(
  nowMs: number,
  playheadMs: number,
  rate: Rate,
): ClockAnchor {
  return { nowMs, playheadMs, rate };
}
