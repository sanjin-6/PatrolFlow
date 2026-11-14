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
  status: '草稿' | '已完成';
  payload: AuditSubmission;
};

type StoredAuditRecord = Omit<AuditRecord, 'manager' | 'inspectionTime' | 'staffOnDuty' | 'status'>
  & Partial<Pick<AuditRecord, 'manager' | 'inspectionTime' | 'staffOnDuty'>>;
type StoredAuditRecordWithLegacyStatus = StoredAuditRecord & { status: AuditRecord['status'] | '待跟進' };

export const reportRecordsStorageKey = 'patrolflow_audit_records';

function isStoredAuditRecord(value: unknown): value is StoredAuditRecordWithLegacyStatus {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Partial<AuditRecord>;
  return typeof record.id === 'string'
    && typeof record.store === 'string'
    && typeof record.date === 'string'
    && typeof record.auditor === 'string'
    && typeof record.count === 'number'
    && (record.status === '草稿' || record.status === '已完成' || record.status === '待跟進')
    && typeof record.payload === 'object'
    && record.payload !== null
    && typeof (record.payload as AuditSubmission).audit_report === 'object'
    && (record.payload as AuditSubmission).audit_report !== null;
}

function stringValue(value: unknown, fallback: unknown): string {
  if (typeof value === 'string') return value;
  return typeof fallback === 'string' ? fallback : '';
}

function normalizeAuditRecord(record: StoredAuditRecordWithLegacyStatus): AuditRecord {
  const report = record.payload.audit_report;
  return {
    ...record,
    manager: stringValue(record.manager, report.store_manager),
    inspectionTime: stringValue(record.inspectionTime, report.audit_time_range),
    staffOnDuty: stringValue(record.staffOnDuty, report.staff_on_duty),
    status: record.status === '草稿' ? '草稿' : '已完成',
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
    status: '已完成',
    payload,
  };
  const updatedRecords = [record, ...records.filter((existing) => !(existing.status === '草稿' && existing.store === record.store && existing.date === record.date))];
  storage.setItem(reportRecordsStorageKey, JSON.stringify(updatedRecords));
  return updatedRecords;
}

export function saveAuditDraft(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  payload: AuditSubmission,
): AuditRecord[] {
  const records = readAuditRecords(storage);
  const { audit_report: report } = payload;
  const existingDraft = records.find((record) => record.status === '草稿' && record.store === report.store_code && record.date === report.audit_date);
  const draft: AuditRecord = {
    id: existingDraft?.id ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
    store: report.store_code,
    date: report.audit_date,
    manager: report.store_manager,
    auditor: report.auditor_name,
    inspectionTime: report.audit_time_range,
    staffOnDuty: report.staff_on_duty,
    count: report.anomaly_count,
    status: '草稿',
    payload: { ...payload, audit_report: { ...report, status: 'DRAFT' } },
  };
  const updatedRecords = [draft, ...records.filter((record) => !(record.status === '草稿' && record.store === draft.store && record.date === draft.date))];
  storage.setItem(reportRecordsStorageKey, JSON.stringify(updatedRecords));
  return updatedRecords;
}
