export type AuditSubmission = {
  metadata: {
    template_code: string;
    version: string;
    created_at: string;
  };
  audit_report: {
    store_code: string;
    audit_date: string;
    store_manager: string;
    auditor_name: string;
    audit_time_range: string;
    staff_on_duty: string;
    anomaly_count: number;
    status: string;
  };
  sections: Record<string, unknown>;
};

export type AuditRecord = {
  id: string;
  store: string;
  date: string;
  manager: string;
  auditor: string;
  inspectionTime: string;
  staffOnDuty: string;
  count: number;
  status: '待跟進' | '已完成';
  payload: AuditSubmission;
};

type StoredAuditRecord = Omit<AuditRecord, 'manager' | 'inspectionTime' | 'staffOnDuty'>
  & Partial<Pick<AuditRecord, 'manager' | 'inspectionTime' | 'staffOnDuty'>>;

export const reportRecordsStorageKey = 'patrolflow_audit_records';

function isStoredAuditRecord(value: unknown): value is StoredAuditRecord {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Partial<AuditRecord>;
  return typeof record.id === 'string'
    && typeof record.store === 'string'
    && typeof record.date === 'string'
    && typeof record.auditor === 'string'
    && typeof record.count === 'number'
    && (record.status === '待跟進' || record.status === '已完成')
    && typeof record.payload === 'object'
    && record.payload !== null
    && typeof (record.payload as AuditSubmission).audit_report === 'object'
    && (record.payload as AuditSubmission).audit_report !== null;
}

function stringValue(value: unknown, fallback: unknown): string {
  if (typeof value === 'string') return value;
  return typeof fallback === 'string' ? fallback : '';
}

function normalizeAuditRecord(record: StoredAuditRecord): AuditRecord {
  const report = record.payload.audit_report;
  return {
    ...record,
    manager: stringValue(record.manager, report.store_manager),
    inspectionTime: stringValue(record.inspectionTime, report.audit_time_range),
    staffOnDuty: stringValue(record.staffOnDuty, report.staff_on_duty),
  };
}

export function readAuditRecords(storage: Pick<Storage, 'getItem'>): AuditRecord[] {
  const saved = storage.getItem(reportRecordsStorageKey);
  if (saved === null) return [];

  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed) || !parsed.every(isStoredAuditRecord)) {
    throw new Error('Stored audit records have an invalid format');
  }
  return parsed.map((record) => normalizeAuditRecord(record));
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
    manager: report.store_manager,
    auditor: report.auditor_name,
    inspectionTime: report.audit_time_range,
    staffOnDuty: report.staff_on_duty,
    count: report.anomaly_count,
    status: report.anomaly_count > 0 ? '待跟進' : '已完成',
    payload,
  };
  const updatedRecords = [record, ...records];
  storage.setItem(reportRecordsStorageKey, JSON.stringify(updatedRecords));
  return updatedRecords;
}
