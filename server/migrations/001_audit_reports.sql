CREATE TABLE audit_reports (
  id UUID PRIMARY KEY,
  store_name TEXT NOT NULL,
  inspection_date DATE NOT NULL,
  store_manager TEXT NOT NULL DEFAULT '',
  auditor_name TEXT NOT NULL DEFAULT '',
  inspection_time TEXT NOT NULL DEFAULT '',
  staff_on_duty TEXT NOT NULL DEFAULT '',
  anomaly_count INTEGER NOT NULL DEFAULT 0 CHECK (anomaly_count >= 0),
  status TEXT NOT NULL CHECK (status IN ('draft', 'completed')),
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX audit_reports_date_idx ON audit_reports (inspection_date DESC, created_at DESC);
CREATE INDEX audit_reports_store_idx ON audit_reports (store_name);
CREATE UNIQUE INDEX audit_reports_one_draft_per_store_date_idx
  ON audit_reports (store_name, inspection_date)
  WHERE status = 'draft';
