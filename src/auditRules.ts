export type TemperatureMode = 'chiller' | 'freezer';

export function inventoryDifference(pos: number, register: number, safe = 0) {
  return register + safe - pos;
}

export function isTemperaturePass(mode: TemperatureMode, outside: number, inside: number) {
  if (mode === 'freezer') return outside <= -18 && inside <= -18;
  return outside >= 0 && outside <= 4 && inside >= 0 && inside <= 4;
}

export function requiresReason(difference: number, reason: string) {
  return difference !== 0 && reason.trim().length === 0;
}
