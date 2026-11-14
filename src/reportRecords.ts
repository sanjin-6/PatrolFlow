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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const message = typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
      ? body.error
      : `Request failed with status ${response.status}`;
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

export async function checkDatabaseConnection(): Promise<void> {
  await request<{ database: string }>('/api/health');
}

export async function fetchAuditRecords(store = ''): Promise<AuditRecord[]> {
  const query = new URLSearchParams({ store });
  const result = await request<{ records: AuditRecord[] }>(`/api/reports?${query}`);
  return result.records;
}

export async function saveAuditDraft(payload: AuditSubmission): Promise<AuditRecord> {
  const result = await request<{ record: AuditRecord }>('/api/reports/drafts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return result.record;
}

export async function submitAuditReport(payload: AuditSubmission): Promise<AuditRecord> {
  const result = await request<{ record: AuditRecord }>('/api/reports', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return result.record;
}
