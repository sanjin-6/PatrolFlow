export type AuditSubmission = {
  metadata: {
    template_code: string;
    version: string;
    created_at: string;
  };
  audit_report: {
    store_code: string;
    audit_date: string;
    auditor_name: string;
    anomaly_count: number;
    status: string;
  };
  sections: Record<string, unknown>;
};

export type AuditRecord = {
  id: string;
  store: string;
  date: string;
  auditor: string;
  count: number;
  status: '待跟進' | '已完成';
  payload: AuditSubmission;
};

export const reportRecordsStorageKey = 'patrolflow_audit_records';

function isAuditRecord(value: unknown): value is AuditRecord {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Partial<AuditRecord>;
  return typeof record.id === 'string'
    && typeof record.store === 'string'
    && typeof record.date === 'string'
    && typeof record.auditor === 'string'
    && typeof record.count === 'number'
    && (record.status === '待跟進' || record.status === '已完成')
    && typeof record.payload === 'object'
    && record.payload !== null;
}

export function readAuditRecords(storage: Pick<Storage, 'getItem'>): AuditRecord[] {
  const saved = storage.getItem(reportRecordsStorageKey);
  if (saved === null) return [];

  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed) || !parsed.every(isAuditRecord)) {
    throw new Error('Stored audit records have an invalid format');
  }
  return parsed;
}

export function appendAuditRecord(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  payload: AuditSubmission,
): AuditRecord[] {
  const records = readAuditRecords(storage);
  const { audit_report: report } = payload;
  const record: AuditRecord = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
    store: report.store_code,
    date: report.audit_date,
    auditor: report.auditor_name,
    count: report.anomaly_count,
    status: report.anomaly_count > 0 ? '待跟進' : '已完成',
    payload,
  };
  const updatedRecords = [record, ...records];
  storage.setItem(reportRecordsStorageKey, JSON.stringify(updatedRecords));
  return updatedRecords;
}
