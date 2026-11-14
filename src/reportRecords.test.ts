import { describe, expect, it } from 'vitest';
import { appendAuditRecord, readAuditRecords, reportRecordsStorageKey, saveAuditDraft, type AuditSubmission } from './reportRecords';

const submission: AuditSubmission = {
  metadata: { template_code: 'STORE_SURPRISE_AUDIT', version: '2026.11', created_at: '2026-11-14T00:00:00.000Z' },
  audit_report: { store_code: '414-美孚', audit_date: '2026-11-14', store_manager: '陳店長', auditor_name: 'Minky', audit_time_range: '09:00 至 10:00', staff_on_duty: '阿明 / 3人', anomaly_count: 2, status: 'SUBMITTED' },
  sections: {},
};

function createStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
}

describe('歷史巡查報告', () => {
  it('每次提交新增一筆記錄並將最新日期排在最前', () => {
    const storage = createStorage();
    const first = appendAuditRecord(storage, submission);
    const secondSubmission = { ...submission, audit_report: { ...submission.audit_report, audit_date: '2026-11-15', anomaly_count: 0 } };
    const records = appendAuditRecord(storage, secondSubmission);

    expect(first).toHaveLength(1);
    expect(records).toHaveLength(2);
    expect(records[0]).toMatchObject({ date: '2026-11-15', store: '414-美孚', manager: '陳店長', auditor: 'Minky', inspectionTime: '09:00 至 10:00', staffOnDuty: '阿明 / 3人', count: 0, status: '已完成' });
    expect(records[1]).toMatchObject({ date: '2026-11-14', count: 2, status: '已完成' });
    expect(readAuditRecords(storage)).toEqual(records);
  });

  it('保存草稿後提交時將同店同日期草稿轉為已完成，不重複保留', () => {
    const storage = createStorage();
    const draft = saveAuditDraft(storage, submission);
    const updatedDraft = saveAuditDraft(storage, { ...submission, audit_report: { ...submission.audit_report, store_manager: '新店長' } });
    const completed = appendAuditRecord(storage, submission);

    expect(draft).toHaveLength(1);
    expect(updatedDraft).toHaveLength(1);
    expect(updatedDraft[0]).toMatchObject({ status: '草稿', manager: '新店長' });
    expect(completed).toHaveLength(1);
    expect(completed[0]).toMatchObject({ status: '已完成', date: '2026-11-14' });
    expect(completed[0].payload.audit_report.status).toBe('SUBMITTED');
  });

  it('可從舊版記錄的提交內容恢復新增欄位', () => {
    const storage = createStorage();
    const legacy = {
      id: 'legacy',
      store: '414-美孚',
      date: '2026-11-14',
      auditor: 'Minky',
      count: 0,
      status: '待跟進',
      payload: submission,
    };
    storage.setItem(reportRecordsStorageKey, JSON.stringify([legacy]));

    expect(readAuditRecords(storage)[0]).toMatchObject({
      manager: '陳店長',
      inspectionTime: '09:00 至 10:00',
      staffOnDuty: '阿明 / 3人',
      status: '已完成',
    });
  });

  it('讀取到不合法的本機資料時回報格式錯誤', () => {
    const storage = createStorage();
    storage.setItem(reportRecordsStorageKey, JSON.stringify([{ date: '2026-11-14' }]));

    expect(() => readAuditRecords(storage)).toThrow('Stored audit records have an invalid format');
  });
});
