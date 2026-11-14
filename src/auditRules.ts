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

export function getSubmitBlockReason(basicInfoComplete: boolean, hasFridgeFailure: boolean): 'basic-info' | 'fridge-follow-up' | null {
  if (!basicInfoComplete) return 'basic-info';
  if (hasFridgeFailure) return 'fridge-follow-up';
  return null;
}
