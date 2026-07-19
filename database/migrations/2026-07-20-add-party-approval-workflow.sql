-- migration: add party approval workflow support to mou_parties
ALTER TABLE mou_parties
  ADD COLUMN IF NOT EXISTS approval_role VARCHAR(32) DEFAULT 'Participant',
  ADD COLUMN IF NOT EXISTS approval_status VARCHAR(32) DEFAULT 'Pending'
    CHECK (approval_status IN ('Pending', 'Approved', 'Rejected', 'Not Required')),
  ADD COLUMN IF NOT EXISTS review_comments TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP NULL;
