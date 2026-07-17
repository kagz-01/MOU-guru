import { type MOU } from "../../database/models/mou.ts";

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
const EMBEDDING_MODEL = "text-embedding-004";

export type SearchResult = {
  mou: Pick<
    MOU,
    | "mou_id"
    | "title"
    | "reference_no"
    | "description"
    | "status"
    | "start_date"
    | "end_date"
    | "governing_law"
  >;
  relevance_score: number; // 0.0 - 1.0
  matched_reason: string; // Human-readable explanation
};

/**
 * Converts a piece of MOU content into a single embedding-friendly string.
 * We concatenate key fields so the embedding captures the full semantic context.
 */
function mouToCorpus(mou: MOU): string {
  return [
    `Title: ${mou.title}`,
    `Reference: ${mou.reference_no}`,
    `Description: ${mou.description || ""}`,
    `Governing Law: ${mou.governing_law || ""}`,
    `Confidentiality: ${mou.confidentiality_level}`,
    `IP Terms: ${mou.ip_terms || ""}`,
    `Renewal Terms: ${mou.renewal_terms || ""}`,
    `Termination Clause: ${mou.termination_clause || ""}`,
    `Status: ${mou.status}`,
  ].filter(Boolean).join(" | ");
}

/**
 * Fetches a vector embedding for a given text using the Gemini Embeddings API.
 */
async function getEmbedding(text: string): Promise<number[]> {
  if (!GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is required for semantic search.");
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${EMBEDDING_MODEL}:embedContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: `models/${EMBEDDING_MODEL}`,
        content: { parts: [{ text }] },
        taskType: "RETRIEVAL_DOCUMENT",
      }),
    },
  );

  if (!response.ok) {
    throw new Error(`Gemini Embeddings API returned ${response.status}`);
  }

  const json = await response.json();
  return json.embedding?.values ?? [];
}

/**
 * Computes the cosine similarity between two embedding vectors.
 * Returns a value from -1 (opposite) to 1 (identical), normalised to 0-1.
 */
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;

  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const similarity = dot / (Math.sqrt(normA) * Math.sqrt(normB));
  // Normalise from [-1,1] to [0,1]
  return (similarity + 1) / 2;
}

/**
 * Performs semantic RAG search across the entire MOU corpus.
 * Embeds the user's natural language query and ranks MOUs by cosine similarity.
 *
 * @param query    Natural language search string from the user
 * @param mous     All MOUs to search across
 * @param topK     How many top results to return (default 5)
 */
export async function semanticSearch(
  query: string,
  mous: MOU[],
  topK = 5,
): Promise<SearchResult[]> {
  if (!GEMINI_API_KEY) {
    // Graceful keyword fallback when no API key is present
    return keywordFallback(query, mous, topK);
  }

  try {
    // 1. Embed the user's query
    const queryEmbedding = await getEmbedding(query);

    // 2. Embed all MOUs in parallel (batch for speed)
    const mouEmbeddings = await Promise.all(
      mous.map((mou) => getEmbedding(mouToCorpus(mou))),
    );

    // 3. Score each MOU by cosine similarity to the query
    const scored = mous.map((mou, i) => ({
      mou,
      score: cosineSimilarity(queryEmbedding, mouEmbeddings[i]),
    }));

    // 4. Sort descending and take top-K
    scored.sort((a, b) => b.score - a.score);

    return scored.slice(0, topK).map(({ mou, score }) => ({
      mou: {
        mou_id: mou.mou_id,
        title: mou.title,
        reference_no: mou.reference_no,
        description: mou.description,
        status: mou.status,
        start_date: mou.start_date,
        end_date: mou.end_date,
        governing_law: mou.governing_law,
      },
      relevance_score: Math.round(score * 100) / 100,
      matched_reason: score > 0.75
        ? "High semantic relevance — strong topical match"
        : score > 0.55
        ? "Moderate relevance — partial thematic overlap"
        : "Low relevance — marginal keyword or context match",
    }));
  } catch (err) {
    console.error(
      "[Semantic Search] Embedding failed, falling back to keyword search:",
      err,
    );
    return keywordFallback(query, mous, topK);
  }
}

/**
 * Simple keyword fallback when the Gemini API is unavailable.
 * Scores MOUs by how many query tokens appear in their text corpus.
 */
function keywordFallback(
  query: string,
  mous: MOU[],
  topK: number,
): SearchResult[] {
  const tokens = query.toLowerCase().split(/\s+/).filter((t) => t.length > 2);

  const scored = mous.map((mou) => {
    const corpus = mouToCorpus(mou).toLowerCase();
    const hits = tokens.filter((t) => corpus.includes(t)).length;
    const score = tokens.length > 0 ? hits / tokens.length : 0;

    return { mou, score };
  });

  scored.sort((a, b) => b.score - a.score);

  return scored
    .filter(({ score }) => score > 0)
    .slice(0, topK)
    .map(({ mou, score }) => ({
      mou: {
        mou_id: mou.mou_id,
        title: mou.title,
        reference_no: mou.reference_no,
        description: mou.description,
        status: mou.status,
        start_date: mou.start_date,
        end_date: mou.end_date,
        governing_law: mou.governing_law,
      },
      relevance_score: Math.round(score * 100) / 100,
      matched_reason: "Keyword match (Gemini API key not configured)",
    }));
}
