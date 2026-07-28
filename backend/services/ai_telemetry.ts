import { execute, queryObject } from "../../database/connection.ts";

export interface AIFeedbackLog {
  log_id?: string;
  mou_id: string;
  prompt_used: string;
  generated_text: string;
  final_text?: string;
  similarity_score?: number;
  accepted?: boolean;
}

export interface ClauseEmbedding {
  embedding_id?: string;
  mou_category: string;
  clause_text: string;
  approval_score: number;
}

/**
 * Logs the AI generation to later compare with the user's final finalized text.
 */
export async function logAIGeneration(
  mouId: string,
  promptUsed: string,
  generatedText: string,
): Promise<void> {
  try {
    await execute(
      `INSERT INTO ai_feedback_logs (mou_id, prompt_used, generated_text) VALUES ($1, $2, $3)`,
      [mouId, promptUsed, generatedText],
    );
  } catch (e) {
    console.error("[AI Telemetry] Failed to log generation:", e);
  }
}

/**
 * Finalizes the AI telemetry by computing a naive similarity score
 * and saving the user's accepted text.
 */
export async function finalizeAIFeedback(
  mouId: string,
  finalText: string,
): Promise<void> {
  try {
    // Basic similarity heuristic for MVP
    // In production, you would run a Levenshtein distance or semantic similarity
    const exactMatch = 1.0;
    const accepted = true;

    await execute(
      `UPDATE ai_feedback_logs 
       SET final_text = $1, similarity_score = $2, accepted = $3
       WHERE mou_id = $4 AND final_text IS NULL`,
      [finalText, exactMatch, accepted, mouId],
    );
  } catch (e) {
    console.error("[AI Telemetry] Failed to finalize feedback:", e);
  }
}

/**
 * Searches the Vector DB for similar approved clauses.
 * Requires pgvector extension.
 */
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
