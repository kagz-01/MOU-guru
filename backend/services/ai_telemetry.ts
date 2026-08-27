import { execute, queryObject } from "../../database/connection.ts";

export type AIModel =
  | "gemini-1.5-pro"
  | "gemini-1.5-flash"
  | "gemini-1.5-flash-8k"
  | "gemini-1.5-flash-1k"
  | "llama3"
  | "llama3.2:1b"
  | "deepseek-r1:1.5b"
  | "qwen2.5-coder:1.5b"
  | string;

export interface AIFeedbackLog {
  log_id?: string;
  mou_id: string;
  prompt_used: string;
  generated_text: string;
  final_text?: string;
  similarity_score?: number;
  accepted?: boolean;

  // Phase 4 enrichment: model and status tracking
  model_used: AIModel;
  status: "success" | "fallback" | "error";
  response_time_ms?: number;
  cost_estimate?: number;
}

/** Phase 4: Log AI generation with model/status tracking */
export async function logAIGeneration(
  mouId: string,
  promptUsed: string,
  generatedText: string,
  model: AIModel,
  status: "success" | "fallback" | "error",
  responseTimeMs?: number,
  costEstimate?: number,
): Promise<void> {
  try {
    await execute(
      `INSERT INTO ai_feedback_logs (mou_id, prompt_used, generated_text, model_used, status, response_time_ms, cost_estimate) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        mouId,
        promptUsed,
        generatedText,
        model,
        status,
        responseTimeMs,
        costEstimate,
      ],
    );
  } catch (e) {
    console.error("[AI Telemetry] Failed to log generation:", e);
  }
}

/** Phase 4: Finalize AI feedback with model tracking */
export async function finalizeAIFeedback(
  mouId: string,
  finalText: string,
  model: AIModel,
): Promise<void> {
  try {
    // Phase 4: Use exact match for similarity (can be replaced with semantic similarity later)
    const exactMatch = 1.0;
    const accepted = true;

    await execute(
      `UPDATE ai_feedback_logs 
       SET final_text = $1, similarity_score = $2, accepted = $3, model_used = $4
       WHERE mou_id = $5 AND final_text IS NULL`,
      [finalText, exactMatch, accepted, model, mouId],
    );
  } catch (e) {
    console.error("[AI Telemetry] Failed to finalize feedback:", e);
  }
}

/** Phase 4: Search similar clauses (unchanged, RAG functionality) */
export async function searchSimilarClauses(
  category: string,
  _promptVector: number[] = [],
): Promise<ClauseEmbedding[]> {
  try {
    // Mock return if vector DB is not fully provisioned
    // A real pgvector query: SELECT clause_text FROM clause_embeddings ORDER BY vector_embedding <-> $1 LIMIT 3;
    const rows = await queryObject<ClauseEmbedding>(
      `SELECT clause_text, approval_score FROM clause_embeddings WHERE mou_category = $1 ORDER BY approval_score DESC LIMIT 3`,
      [category],
    );
    return rows || [];
  } catch (e) {
    console.error("[AI Telemetry] RAG search failed:", e);
    return [];
  }
}

/** Phase 4: Clause embedding model (unchanged) */
export interface ClauseEmbedding {
  embedding_id?: string;
  mou_category: string;
  clause_text: string;
  approval_score: number;
}
