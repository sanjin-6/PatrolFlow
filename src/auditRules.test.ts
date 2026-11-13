import { describe, expect, it } from 'vitest';
import { inventoryDifference, isTemperaturePass, requiresReason } from './auditRules';

describe('巡查计算规则', () => {
  it('按 B + C - A 计算库存差异', () => {
    expect(inventoryDifference(10, 8, 3)).toBe(1);
    expect(inventoryDifference(10, 10)).toBe(0);
  });

  it('按冷藏与急冻标准判定温度', () => {
    expect(isTemperaturePass('chiller', 0, 4)).toBe(true);
    expect(isTemperaturePass('chiller', 4.1, 4)).toBe(false);
    expect(isTemperaturePass('freezer', -18, -19)).toBe(true);
    expect(isTemperaturePass('freezer', -17.9, -19)).toBe(false);
  });

  it('差异存在时强制填写原因', () => {
    expect(requiresReason(0, '')).toBe(false);
    expect(requiresReason(2, '')).toBe(true);
    expect(requiresReason(-1, '已复核')).toBe(false);
  });
});
