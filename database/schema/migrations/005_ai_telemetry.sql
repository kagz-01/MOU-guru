-- Migration: 005_ai_telemetry.sql
-- Description: Create tables for AI telemetry, RAG, and Human-in-the-Loop tracking

-- Enable pgvector if supported (PostgreSQL). If using CockroachDB without native support,
-- this might need to be adapted or run on a separate pgvector-enabled instance.
CREATE EXTENSION IF NOT EXISTS vector;

-- Stores anonymized successful clauses and their embeddings for RAG
CREATE TABLE IF NOT EXISTS clause_embeddings (
    embedding_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mou_category VARCHAR(100) NOT NULL,
    clause_text TEXT NOT NULL,
    vector_embedding vector(768), -- Assuming 768 dimensions (e.g. nomic-embed-text)
    approval_score DECIMAL(5,2) DEFAULT 0.0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_clause_embeddings_category ON clause_embeddings(mou_category);
-- Create an HNSW index on the vector column if using pgvector 0.5+
-- CREATE INDEX IF NOT EXISTS idx_clause_embeddings_vector ON clause_embeddings USING hnsw (vector_embedding vector_l2_ops);

-- Tracks AI generations vs User finalized text for continuous learning
CREATE TABLE IF NOT EXISTS ai_feedback_logs (
    log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
    prompt_used TEXT,
    generated_text TEXT NOT NULL,
    final_text TEXT,
    similarity_score DECIMAL(5,2),
    accepted BOOLEAN,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ai_feedback_logs_mou_id ON ai_feedback_logs(mou_id);
CREATE INDEX IF NOT EXISTS idx_ai_feedback_logs_accepted ON ai_feedback_logs(accepted);
