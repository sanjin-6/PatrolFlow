import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchAuditRecords, saveAuditDraft, submitAuditReport, type AuditSubmission } from './reportRecords';

const submission: AuditSubmission = {
  metadata: { template_code: 'STORE_SURPRISE_AUDIT', version: '2026.11', created_at: '2026-11-14T00:00:00.000Z' },
  audit_report: { store_code: '414-美孚', audit_date: '2026-11-14', store_manager: '陳店長', auditor_name: 'Minky', audit_time_range: '09:00 至 10:00', staff_on_duty: '阿明 / 3人', anomaly_count: 2, status: 'SUBMITTED' },
  sections: {},
};

afterEach(() => vi.unstubAllGlobals());

describe('巡查報告 API', () => {
  it('以 URL query 取得資料庫歷史記錄', async () => {
    const records = [{ id: 'report-1', store: '414-美孚' }];
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ records }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchAuditRecords('414-美孚')).resolves.toEqual(records);
    expect(fetchMock).toHaveBeenCalledWith('/api/reports?store=414-%E7%BE%8E%E5%AD%9A', expect.any(Object));
  });

  it('將草稿 JSON 傳給資料庫 API', async () => {
    const record = { id: 'draft-1', status: '草稿' };
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ record }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(saveAuditDraft(submission)).resolves.toEqual(record);
    expect(fetchMock).toHaveBeenCalledWith('/api/reports/drafts', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify(submission),
    }));
  });

  it('將正式提交送到 API，並明確回報資料庫錯誤', async () => {
    const record = { id: 'complete-1', status: '已完成' };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ record }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'Database request failed' }), { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(submitAuditReport(submission)).resolves.toEqual(record);
    await expect(submitAuditReport(submission)).rejects.toThrow('Database request failed');
  });
});
