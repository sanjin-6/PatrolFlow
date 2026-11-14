export function inventoryDifference(pos: number, register: number, safe = 0) {
  return register + safe - pos;
}

export type TemperatureStatus = '' | 'pass' | 'fail';

export function hasTemperatureFailure(outsideStatus: TemperatureStatus, insideStatus: TemperatureStatus) {
  return outsideStatus === 'fail' || insideStatus === 'fail';
}

export function requiresReason(difference: number, reason: string) {
  return difference !== 0 && reason.trim().length === 0;
}
