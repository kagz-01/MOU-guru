-- Migration: 006_wallet_topup.sql
-- Description: Create wallet_topup_transactions table for M-Pesa wallet top-up tracking

CREATE TABLE IF NOT EXISTS wallet_topup_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  checkout_request_id VARCHAR(255) UNIQUE NOT NULL,
  merchant_request_id VARCHAR(255),
  phone_number VARCHAR(20) NOT NULL,
  amount INT NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  mpesa_receipt_number VARCHAR(100),
  result_desc TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_wallet_topup_tenant_id ON wallet_topup_transactions (tenant_id);
CREATE INDEX IF NOT EXISTS idx_wallet_topup_checkout ON wallet_topup_transactions (checkout_request_id);
