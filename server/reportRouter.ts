import { randomUUID } from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import type { Pool } from 'pg';
import type { AuditRecord, AuditSubmission } from '../src/reportRecords';

type ReportRow = {
  id: string;
  store_name: string;
  inspection_date: string;
  store_manager: string;
  auditor_name: string;
  inspection_time: string;
  staff_on_duty: string;
  anomaly_count: number;
  status: 'draft' | 'completed';
  payload: AuditSubmission;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAuditSubmission(value: unknown): value is AuditSubmission {
  if (!isObject(value) || !isObject(value.metadata) || !isObject(value.audit_report) || !isObject(value.sections)) return false;
  const report = value.audit_report;
  const date = typeof report.audit_date === 'string' ? new Date(`${report.audit_date}T00:00:00.000Z`) : null;
  return typeof value.metadata.template_code === 'string'
    && typeof value.metadata.version === 'string'
    && typeof value.metadata.created_at === 'string'
    && typeof report.store_code === 'string' && report.store_code.trim().length > 0
    && typeof report.audit_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(report.audit_date)
    && date !== null && !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === report.audit_date
    && typeof report.store_manager === 'string'
    && typeof report.auditor_name === 'string'
    && typeof report.audit_time_range === 'string'
    && typeof report.staff_on_duty === 'string'
    && typeof report.anomaly_count === 'number' && Number.isInteger(report.anomaly_count) && report.anomaly_count >= 0
    && typeof report.status === 'string';
}

function toAuditRecord(row: ReportRow): AuditRecord {
  return {
    id: row.id,
    store: row.store_name,
    date: row.inspection_date,
    manager: row.store_manager,
    auditor: row.auditor_name,
    inspectionTime: row.inspection_time,
    staffOnDuty: row.staff_on_duty,
    count: row.anomaly_count,
    status: row.status === 'draft' ? '草稿' : '已完成',
    payload: row.payload,
  };
}

function sendError(response: Response, error: unknown) {
  console.error('Audit report database request failed', error);
  response.status(500).json({ error: 'Database request failed' });
}

export function createReportRouter(pool: Pool) {
  const router = Router();

  router.get('/health', async (_request, response) => {
    try {
      await pool.query('SELECT 1');
      response.json({ database: 'connected' });
    } catch (error) {
      sendError(response, error);
    }
  });

  router.get('/reports', async (request, response) => {
    try {
      const store = typeof request.query.store === 'string' ? request.query.store : '';
      const result = await pool.query<ReportRow>(
        `SELECT id, store_name, inspection_date::text, store_manager, auditor_name,
                inspection_time, staff_on_duty, anomaly_count, status, payload
         FROM audit_reports
         WHERE store_name ILIKE $1
         ORDER BY inspection_date DESC, created_at DESC`,
        [`%${store}%`],
      );
      response.json({ records: result.rows.map(toAuditRecord) });
    } catch (error) {
      sendError(response, error);
    }
  });

  router.get('/reports/:id', async (request, response) => {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(request.params.id)) {
      response.status(400).json({ error: 'Invalid report ID' });
      return;
    }
    try {
      const result = await pool.query<ReportRow>(
        `SELECT id, store_name, inspection_date::text, store_manager, auditor_name,
                inspection_time, staff_on_duty, anomaly_count, status, payload
         FROM audit_reports WHERE id = $1`,
        [request.params.id],
      );
      if (!result.rows[0]) {
        response.status(404).json({ error: 'Report not found' });
        return;
      }
      response.json({ record: toAuditRecord(result.rows[0]) });
    } catch (error) {
      sendError(response, error);
    }
  });

  router.post('/reports/drafts', async (request: Request, response: Response) => {
    if (!isAuditSubmission(request.body)) {
      response.status(400).json({ error: 'Invalid report payload' });
      return;
    }
    const payload = withStatus(request.body, 'DRAFT');
    const report = payload.audit_report;
    try {
      const result = await pool.query<ReportRow>(
        `INSERT INTO audit_reports
           (id, store_name, inspection_date, store_manager, auditor_name, inspection_time,
            staff_on_duty, anomaly_count, status, payload)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'draft', $9::jsonb)
         ON CONFLICT (store_name, inspection_date) WHERE status = 'draft'
         DO UPDATE SET store_manager = EXCLUDED.store_manager, auditor_name = EXCLUDED.auditor_name,
                       inspection_time = EXCLUDED.inspection_time, staff_on_duty = EXCLUDED.staff_on_duty,
                       anomaly_count = EXCLUDED.anomaly_count, payload = EXCLUDED.payload,
                       updated_at = NOW()
         RETURNING id, store_name, inspection_date::text, store_manager, auditor_name,
                   inspection_time, staff_on_duty, anomaly_count, status, payload`,
        [randomUUID(), report.store_code, report.audit_date, report.store_manager, report.auditor_name,
          report.audit_time_range, report.staff_on_duty, report.anomaly_count, JSON.stringify(payload)],
      );
      response.status(200).json({ record: toAuditRecord(result.rows[0]) });
    } catch (error) {
      sendError(response, error);
    }
  });

  router.post('/reports', async (request: Request, response: Response) => {
    if (!isAuditSubmission(request.body)) {
      response.status(400).json({ error: 'Invalid report payload' });
      return;
    }
    if (!request.body.audit_report.store_manager.trim() || !request.body.audit_report.auditor_name.trim()) {
      response.status(400).json({ error: 'Store manager and auditor are required' });
      return;
    }
    const payload = withStatus(request.body, 'SUBMITTED');
    const report = payload.audit_report;
    let client;
    try {
      client = await pool.connect();
      await client.query('BEGIN');
      await client.query(
        `DELETE FROM audit_reports
         WHERE store_name = $1 AND inspection_date = $2 AND status = 'draft'`,
        [report.store_code, report.audit_date],
      );
      const result = await client.query<ReportRow>(
        `INSERT INTO audit_reports
           (id, store_name, inspection_date, store_manager, auditor_name, inspection_time,
            staff_on_duty, anomaly_count, status, payload)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'completed', $9::jsonb)
         RETURNING id, store_name, inspection_date::text, store_manager, auditor_name,
                   inspection_time, staff_on_duty, anomaly_count, status, payload`,
        [randomUUID(), report.store_code, report.audit_date, report.store_manager, report.auditor_name,
          report.audit_time_range, report.staff_on_duty, report.anomaly_count, JSON.stringify(payload)],
      );
      await client.query('COMMIT');
      response.status(201).json({ record: toAuditRecord(result.rows[0]) });
    } catch (error) {
      if (client) {
        try {
          await client.query('ROLLBACK');
        } catch (rollbackError) {
          console.error('Unable to rollback report submission transaction', rollbackError);
        }
      }
      sendError(response, error);
    } finally {
      client?.release();
    }
  });

  return router;
}

function withStatus(payload: AuditSubmission, status: 'DRAFT' | 'SUBMITTED'): AuditSubmission {
  return { ...payload, audit_report: { ...payload.audit_report, status } };
}
