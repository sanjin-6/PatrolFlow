export function inventoryDifference(pos: number, register: number, safe = 0) {
  return register + safe - pos;
}

export function formatTimeRange(start: string, end: string) {
  return start && end ? `${start} 至 ${end}` : start || end;
}

export type TemperatureStatus = '' | 'pass' | 'fail';

export function hasTemperatureFailure(outsideStatus: TemperatureStatus, insideStatus: TemperatureStatus) {
  return outsideStatus === 'fail' || insideStatus === 'fail';
}

export function requiresReason(difference: number, reason: string) {
  return difference !== 0 && reason.trim().length === 0;
}
