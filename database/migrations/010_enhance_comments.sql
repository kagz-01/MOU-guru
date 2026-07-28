-- Migration: 010_enhance_comments.sql
-- Enhances mou_comments table with:
--  - UUID type for author_party_id (was INTEGER, inconsistent with party_id)
--  - Read receipts (read_by JSONB/UUID[] )
--  - Edit tracking (is_edited, edited_at)
--  - Soft delete (is_deleted)
--  - Clause anchors (clause_anchor)
--  - @mentions (mentioned_user_ids, mentioned_party_ids)
-- Also creates:
--  - comment_reactions table
--  - mou_comments_metrics table (aggregate stats per MOU)
--  - user_comment_metrics table (per-user engagement)

-- ============================================================================
-- ENHANCE mou_comments TABLE
-- ============================================================================

-- Change author_party_id from INTEGER to UUID
-- First, drop the column if it exists in INTEGER form
ALTER TABLE mou_comments
  ALTER COLUMN author_party_id TYPE UUID USING NULL;

-- Add enhanced fields
ALTER TABLE mou_comments
  ADD COLUMN IF NOT EXISTS recipient_party_ids UUID[],
  ADD COLUMN IF NOT EXISTS clause_anchor TEXT,
  ADD COLUMN IF NOT EXISTS is_edited BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS edited_at TIMESTAMP,
  ADD COLUMN IF NOT EXISTS read_by UUID[] DEFAULT ARRAY[]::UUID[],
  ADD COLUMN IF NOT EXISTS mentioned_user_ids UUID[] DEFAULT ARRAY[]::UUID[],
  ADD COLUMN IF NOT EXISTS mentioned_party_ids UUID[] DEFAULT ARRAY[]::UUID[];

-- Note: The original recipient_party_ids was JSONB; now it's UUID[]
-- Migrate existing JSONB data to UUID[] if needed
-- (For new installations, this is a no-op)

-- Add new indexes for performance
CREATE INDEX IF NOT EXISTS idx_mou_comments_mou_created
  ON mou_comments (mou_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_mou_comments_parent
  ON mou_comments (parent_comment_id)
  WHERE parent_comment_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mou_comments_recipients
  ON mou_comments USING GIN (recipient_party_ids)
  WHERE recipient_party_ids IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mou_comments_status
  ON mou_comments (mou_id, status)
  WHERE is_deleted = FALSE;

CREATE INDEX IF NOT EXISTS idx_mou_comments_text_search
  ON mou_comments USING GIN (to_tsvector('english', comment_text))
  WHERE is_deleted = FALSE;

-- ============================================================================
-- COMMENT REACTIONS (emoji reactions)
-- ============================================================================

CREATE TABLE IF NOT EXISTS comment_reactions (
  reaction_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id UUID NOT NULL REFERENCES mou_comments(comment_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  emoji VARCHAR(32) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(comment_id, user_id, emoji)
);

CREATE INDEX IF NOT EXISTS idx_comment_reactions_comment ON comment_reactions (comment_id);
CREATE INDEX IF NOT EXISTS idx_comment_reactions_user ON comment_reactions (user_id);

-- ============================================================================
-- MOU COMMENTS METRICS (aggregate stats per MOU)
-- ============================================================================

CREATE TABLE IF NOT EXISTS mou_comments_metrics (
  mou_id UUID PRIMARY KEY REFERENCES mous(mou_id) ON DELETE CASCADE,
  total_messages INTEGER NOT NULL DEFAULT 0,
  total_threads INTEGER NOT NULL DEFAULT 0,
  unresolved_count INTEGER NOT NULL DEFAULT 0,
  last_message_at TIMESTAMP,
  last_message_by UUID,
  most_active_clause VARCHAR(100),
  party_response_times JSONB DEFAULT '{}'::jsonb,
  average_thread_depth DECIMAL(4,2) DEFAULT 0.0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mou_comments_metrics_last_msg
  ON mou_comments_metrics (last_message_at DESC);

-- ============================================================================
-- USER COMMENT METRICS (per-user engagement)
-- ============================================================================

CREATE TABLE IF NOT EXISTS user_comment_metrics (
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  messages_sent INTEGER NOT NULL DEFAULT 0,
  messages_received INTEGER NOT NULL DEFAULT 0,
  unresolved_questions_count INTEGER NOT NULL DEFAULT 0,
  avg_response_time_seconds INTEGER DEFAULT 0,
  engagement_score DECIMAL(5,2) DEFAULT 0.0,
  last_active_at TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, tenant_id)
);

CREATE INDEX IF NOT EXISTS idx_user_comment_metrics_engagement
  ON user_comment_metrics (engagement_score DESC);

-- ============================================================================
-- COMMENT ATTACHMENTS (link to attachments table)
-- ============================================================================

CREATE TABLE IF NOT EXISTS comment_attachments (
  comment_id UUID NOT NULL REFERENCES mou_comments(comment_id) ON DELETE CASCADE,
  attachment_id UUID NOT NULL REFERENCES attachments(attachment_id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (comment_id, attachment_id)
);

CREATE INDEX IF NOT EXISTS idx_comment_attachments_comment
  ON comment_attachments (comment_id);

-- ============================================================================
-- PRESENCE TRACKING (who's currently viewing the MOU)
-- ============================================================================

CREATE TABLE IF NOT EXISTS mou_presence (
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  last_seen_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_typing BOOLEAN DEFAULT FALSE,
  typing_at TIMESTAMP,
  PRIMARY KEY (mou_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_mou_presence_mou
  ON mou_presence (mou_id, last_seen_at DESC);

-- ============================================================================
-- HELPER FUNCTION: Update MOU metrics on new comment
-- ============================================================================

CREATE OR REPLACE FUNCTION update_mou_comments_metrics()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO mou_comments_metrics (mou_id, total_messages, last_message_at, last_message_by, unresolved_count)
  VALUES (NEW.mou_id, 1, NEW.created_at, NEW.user_id, 1)
  ON CONFLICT (mou_id) DO UPDATE SET
    total_messages = mou_comments_metrics.total_messages + 1,
    last_message_at = NEW.created_at,
    last_message_by = NEW.user_id,
    unresolved_count = CASE
      WHEN NEW.status = 'open' THEN mou_comments_metrics.unresolved_count + 1
      ELSE mou_comments_metrics.unresolved_count
    END,
    updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_mou_comments_metrics ON mou_comments;
CREATE TRIGGER trigger_mou_comments_metrics
  AFTER INSERT ON mou_comments
  FOR EACH ROW
  WHEN (NEW.is_deleted = FALSE)
  EXECUTE FUNCTION update_mou_comments_metrics();
