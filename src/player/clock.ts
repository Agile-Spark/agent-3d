import type { Rate } from "../types/contract";

export interface ClockAnchor {
  nowMs: number;
  playheadMs: number;
  rate: Rate;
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
