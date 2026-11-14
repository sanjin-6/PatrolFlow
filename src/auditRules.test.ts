import { describe, expect, it } from 'vitest';
import { formatTimeRange, getSubmitBlockReason, hasTemperatureFailure, inventoryDifference, isTimeRangeValid } from './auditRules';

describe('巡查计算规则', () => {
  it('按 B + C - A 计算库存差异', () => {
    expect(inventoryDifference(10, 8, 3)).toBe(1);
    expect(inventoryDifference(10, 10)).toBe(0);
  });

  it('格式化检查起止时间', () => {
    expect(formatTimeRange('13:45', '14:35')).toBe('13:45 至 14:35');
    expect(formatTimeRange('', '14:35')).toBe('14:35');
    expect(formatTimeRange('', '')).toBe('');
  });

  it('檢查結束時間不可早於開始時間', () => {
    expect(isTimeRangeValid('15:17', '17:22')).toBe(true);
    expect(isTimeRangeValid('15:17', '15:17')).toBe(true);
    expect(isTimeRangeValid('17:22', '15:17')).toBe(false);
    expect(isTimeRangeValid('', '15:17')).toBe(true);
    expect(isTimeRangeValid('15:17', '')).toBe(true);
  });

  it('只按使用者手動選擇標記不合格溫度', () => {
    expect(hasTemperatureFailure('', '')).toBe(false);
    expect(hasTemperatureFailure('pass', 'pass')).toBe(false);
    expect(hasTemperatureFailure('fail', 'pass')).toBe(true);
    expect(hasTemperatureFailure('pass', 'fail')).toBe(true);
  });

  it('雪櫃溫度是否合格不影響提交，只檢查基本必填資料', () => {
    expect(getSubmitBlockReason(true)).toBeNull();
    expect(getSubmitBlockReason(false)).toBe('basic-info');
  });
});
