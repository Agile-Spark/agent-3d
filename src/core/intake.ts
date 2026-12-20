export function normalizeQuestion(raw: string): {
  original: string;
  trimmed: string;
  empty: boolean;
} {
  const trimmed = raw.trim();
  return {
    original: raw,
    trimmed,
    empty: trimmed.length === 0,
  };
}

export function canStartOrchestration(raw: string): boolean {
  return !normalizeQuestion(raw).empty;
}

export function selectedLanes(input: {
  hasApplicationId: boolean;
  needsPolicy: boolean;
}): { tool: boolean; retrieval: boolean } {
  return {
    tool: input.hasApplicationId,
    retrieval: input.needsPolicy,
  };
}
