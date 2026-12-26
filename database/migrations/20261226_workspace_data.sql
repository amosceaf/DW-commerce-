-- DW Commerce: persist the existing UI workspace server-side per company.
-- Tenant identity is derived by the Worker from the signed JWT, not request data.
-- 2026-12-26: tenant-scoped workspace persistence used by the DW Commerce UI.
-- Every row is keyed by the authenticated company's UUID; the API derives this
-- identifier from the signed JWT and never accepts a tenant id from the browser.
CREATE TABLE IF NOT EXISTS commerce.workspace_data (
  company_id uuid NOT NULL REFERENCES commerce.companies(id) ON DELETE CASCADE,
  data_key text NOT NULL CHECK (data_key IN ('products','products_trash','customers','customers_trash','orders','orders_archive','order_history','activity_log','profile')),
  payload jsonb NOT NULL DEFAULT '[]'::jsonb,
  version bigint NOT NULL DEFAULT 1,
  updated_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (company_id, data_key),
  CHECK (pg_column_size(payload) <= 1048576)
);
CREATE INDEX IF NOT EXISTS workspace_data_updated_idx ON commerce.workspace_data(company_id, updated_at DESC);
