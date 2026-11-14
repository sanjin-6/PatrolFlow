import { describe, expect, it } from 'vitest';
import { formatTimeRange, hasTemperatureFailure, inventoryDifference, requiresReason } from './auditRules';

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

  it('只按使用者手動選擇標記不合格溫度', () => {
    expect(hasTemperatureFailure('', '')).toBe(false);
    expect(hasTemperatureFailure('pass', 'pass')).toBe(false);
    expect(hasTemperatureFailure('fail', 'pass')).toBe(true);
    expect(hasTemperatureFailure('pass', 'fail')).toBe(true);
  });

  it('差異存在時強制填写原因', () => {
    expect(requiresReason(0, '')).toBe(false);
    expect(requiresReason(2, '')).toBe(true);
    expect(requiresReason(-1, '已复核')).toBe(false);
  });
});
