CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('empresa','motoboy')),
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES profiles(id),
  courier_id UUID REFERENCES profiles(id),
  customer_name TEXT NOT NULL,
  destination TEXT NOT NULL,
  distance_km NUMERIC(7,2) NOT NULL CHECK (distance_km > 0 AND distance_km <= 100),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','on_route','completed','cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  delivered_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS deliveries_company_created_idx ON deliveries(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS deliveries_courier_created_idx ON deliveries(courier_id, created_at DESC);