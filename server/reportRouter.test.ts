import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import type { Pool } from 'pg';
import { createApp } from './app';

const reportRow = {
  id: '00000000-0000-4000-8000-000000000001',
  store_name: '414-美孚',
  inspection_date: '2026-11-14',
  store_manager: '陳店長',
  auditor_name: 'Minky',
  inspection_time: '09:00 至 10:00',
  staff_on_duty: '阿明 / 3人',
  anomaly_count: 0,
  status: 'completed',
  payload: {
    metadata: { template_code: 'STORE_SURPRISE_AUDIT', version: '2026.11', created_at: '2026-11-14T00:00:00.000Z' },
    audit_report: { store_code: '414-美孚', audit_date: '2026-11-14', store_manager: '陳店長', auditor_name: 'Minky', audit_time_range: '09:00 至 10:00', staff_on_duty: '阿明 / 3人', anomaly_count: 0, status: 'SUBMITTED' },
    sections: {},
  },
};

function createPoolMock(query: Pool['query'], connect?: Pool['connect']) {
  return { query, connect } as unknown as Pool;
}

afterEach(() => vi.restoreAllMocks());

describe('巡查報告 API server', () => {
  it('以參數化查詢傳回報告歷史', async () => {
    const query = vi.fn().mockResolvedValue({ rows: [reportRow], rowCount: 1 });
    const response = await request(createApp(createPoolMock(query))).get('/api/reports?store=414');

    expect(response.status).toBe(200);
    expect(response.body.records[0]).toMatchObject({
      store: '414-美孚',
      date: '2026-11-14',
      manager: '陳店長',
      status: '已完成',
    });
    expect(query).toHaveBeenCalledWith(expect.stringContaining('store_name ILIKE $1'), ['%414%']);
  });

  it('拒絕格式錯誤的報告 payload', async () => {
    const query = vi.fn();
    const response = await request(createApp(createPoolMock(query))).post('/api/reports').send({ audit_report: {} });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Invalid report payload');
    expect(query).not.toHaveBeenCalled();
  });

  it('以資料庫 upsert 保存草稿並標記 payload 狀態', async () => {
    const query = vi.fn().mockResolvedValue({ rows: [reportRow], rowCount: 1 });
    const payload = { ...reportRow.payload, audit_report: { ...reportRow.payload.audit_report, store_manager: '' } };
    const response = await request(createApp(createPoolMock(query))).post('/api/reports/drafts').send(payload);

    expect(response.status).toBe(200);
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("ON CONFLICT (store_name, inspection_date) WHERE status = 'draft'"),
      expect.arrayContaining([expect.any(String), '414-美孚', '2026-11-14', '', 'Minky', expect.any(String), expect.any(String), 0, expect.any(String)]),
    );
    const savedPayload = JSON.parse(query.mock.calls[0][1][8] as string);
    expect(savedPayload.audit_report.status).toBe('DRAFT');
  });

  it('正式提交時要求分店負責人及巡查員姓名', async () => {
    const connect = vi.fn();
    const payload = { ...reportRow.payload, audit_report: { ...reportRow.payload.audit_report, store_manager: '' } };
    const response = await request(createApp(createPoolMock(vi.fn(), connect))).post('/api/reports').send(payload);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Store manager and auditor are required');
    expect(connect).not.toHaveBeenCalled();
  });

  it('正式提交時以交易刪除同店同日草稿並插入完成記錄', async () => {
    const clientQuery = vi.fn().mockImplementation(async (sql: string) => ({
      rows: sql.includes('RETURNING') ? [reportRow] : [],
      rowCount: 1,
    }));
    const release = vi.fn();
    const connect = vi.fn().mockResolvedValue({ query: clientQuery, release });
    const response = await request(createApp(createPoolMock(vi.fn(), connect)))
      .post('/api/reports')
      .send(reportRow.payload);

    expect(response.status).toBe(201);
    expect(response.body.record.status).toBe('已完成');
    const statements = clientQuery.mock.calls.map(([sql]) => sql);
    expect(statements).toEqual(expect.arrayContaining([
      'BEGIN',
      expect.stringContaining("status = 'draft'"),
      'COMMIT',
    ]));
    expect(release).toHaveBeenCalledOnce();
  });
});
