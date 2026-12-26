-- DW Commerce — schéma initial PostgreSQL / Neon
-- À exécuter sur le projet Neon DW Commerce existant après validation.
-- Les tables métier sont cloisonnées par tenant_id (entreprise).
create extension if not exists pgcrypto;
create table if not exists tenants (
 id uuid primary key default gen_random_uuid(),
 business_name text not null,
 slug text unique not null,
 created_at timestamptz not null default now()
);
create table if not exists users (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references tenants(id) on delete cascade,
 full_name text not null,
 email text not null unique,
 role text not null default 'owner' check (role in ('owner','manager','staff')),
 created_at timestamptz not null default now()
);
create table if not exists products (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references tenants(id) on delete cascade,
 name text not null,
 description text,
 sku text,
 category text,
 price numeric(14,2) not null default 0 check(price >= 0),
 stock_quantity integer not null default 0,
 image_url text,
 is_published boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists products_tenant_idx on products(tenant_id);
create table if not exists customers (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references tenants(id) on delete cascade,
 full_name text not null,
 email text,
 phone text,
 created_at timestamptz not null default now()
);
create index if not exists customers_tenant_idx on customers(tenant_id);
create table if not exists orders (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references tenants(id) on delete cascade,
 customer_id uuid references customers(id) on delete set null,
 order_number text not null,
 status text not null default 'pending' check(status in ('pending','confirmed','preparing','shipped','delivered','cancelled')),
 subtotal numeric(14,2) not null default 0,
 delivery_fee numeric(14,2) not null default 0,
 total numeric(14,2) not null default 0,
 currency char(3) not null default 'XOF',
 created_at timestamptz not null default now(),
 unique(tenant_id,order_number)
);
create index if not exists orders_tenant_idx on orders(tenant_id,created_at desc);
create table if not exists order_items (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references orders(id) on delete cascade,
 product_id uuid references products(id) on delete set null,
 product_name text not null,
 quantity integer not null check(quantity > 0),
 unit_price numeric(14,2) not null check(unit_price >= 0)
);
create table if not exists stock_movements (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references tenants(id) on delete cascade,
 product_id uuid not null references products(id) on delete cascade,
 movement_type text not null check(movement_type in ('in','out','adjustment')),
 quantity integer not null,
 note text,
 created_at timestamptz not null default now()
);
create table if not exists subscriptions (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references tenants(id) on delete cascade,
 plan_code text not null,
 status text not null default 'trial',
 provider_reference text,
 started_at timestamptz,
 expires_at timestamptz,
 created_at timestamptz not null default now()
);
-- IMPORTANT : aucune clé Neon ni secret ne doit être placé dans le JavaScript public.
-- Ajouter l'authentification serveur, les politiques RLS et les contrôles d'accès
-- avant toute utilisation de données réelles ou ouverture multi-entreprises.

-- Abonnements SaaS DW Commerce : les paiements sont encaissés par Digital World / SaaS Pay.
-- La confirmation serveur du paiement active l'abonnement ; l'expiration ne supprime jamais les données.
create table if not exists commerce.subscriptions (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references commerce.companies(id) on delete cascade,
 plan_code text not null default 'dwcommerce' check (plan_code = 'dwcommerce'),
 status text not null default 'pending' check (status in ('pending','trialing','active','expired','past_due','cancelled')),
 billing_period text check (billing_period in ('1_month','3_months','6_months','12_months')),
 starts_at timestamptz,
 ends_at timestamptz,
 provider text not null default 'saspay',
 provider_reference text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists subscriptions_company_status_idx
 on commerce.subscriptions(company_id, status, ends_at desc);

create table if not exists commerce.subscription_payments (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references commerce.companies(id) on delete cascade,
 subscription_id uuid references commerce.subscriptions(id) on delete set null,
 amount_xof integer not null check (amount_xof in (6000,18000,33000,66000)),
 duration_months smallint not null check (duration_months in (1,3,6,12)),
 status text not null default 'pending' check (status in ('pending','paid','failed')),
 provider text not null default 'saspay',
 provider_reference text,
 checkout_url text,
 callback_token_hash text not null unique,
 created_at timestamptz not null default now(),
 paid_at timestamptz,
 updated_at timestamptz not null default now()
);
create index if not exists subscription_payments_company_created_idx
 on commerce.subscription_payments(company_id, created_at desc);


-- Essai gratuit de 7 jours à la création d'un commerce.
-- Exception : franckamosceaf@gmail.com bénéficie d'un accès permanent gratuit.
create or replace function commerce.assign_initial_access()
returns trigger language plpgsql as $$
begin
 if lower(coalesce(new.email,'')) = 'franckamosceaf@gmail.com' then
  insert into commerce.subscriptions(company_id,plan_code,status,billing_period,starts_at,ends_at,provider)
  values(new.id,'dwcommerce','active',null,now(),null,'complimentary');
 else
  insert into commerce.subscriptions(company_id,plan_code,status,billing_period,starts_at,ends_at,provider)
  values(new.id,'dwcommerce','trialing',null,now(),now()+interval '7 days','trial');
 end if;
 return new;
end;
$$;

 drop trigger if exists companies_initial_access on commerce.companies;
create trigger companies_initial_access
after insert on commerce.companies
for each row execute function commerce.assign_initial_access();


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
