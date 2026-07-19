-- Create mou_payments table for tracking M-PESA transactions
CREATE TABLE IF NOT EXISTS mou_payments (
  payment_id VARCHAR(255) PRIMARY KEY,
  mou_id VARCHAR(255) NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  party_id INT NOT NULL REFERENCES mou_parties(party_id) ON DELETE CASCADE,
  tenant_id VARCHAR(255) NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  amount DECIMAL(10, 2) NOT NULL,
  phone_number VARCHAR(20) NOT NULL,
  checkout_request_id VARCHAR(255) UNIQUE NOT NULL,
  mpesa_receipt_number VARCHAR(255),
  status VARCHAR(50) NOT NULL DEFAULT 'Pending', -- Pending, Completed, Failed, Cancelled
  payment_type VARCHAR(50) NOT NULL DEFAULT 'pay_per_document', -- pay_per_document, premium_feature, rush_processing
  metadata JSONB DEFAULT '{}',
  result_desc TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  INDEX idx_mou_payments_mou_id (mou_id),
  INDEX idx_mou_payments_party_id (party_id),
  INDEX idx_mou_payments_tenant_id (tenant_id),
  INDEX idx_mou_payments_checkout_request_id (checkout_request_id),
  INDEX idx_mou_payments_status (status)
);
