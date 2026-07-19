// backend/engine/tools/legal_context.ts
// The Legal Factor: Dynamic RAG-based Statute Retrieval System
// Searches the legal_statutes database table for relevant clauses.

import { queryObject } from "../../../database/connection.ts";

export interface LegalStatute {
  statute_id: string;
  jurisdiction: string;
  act_title: string;
  part_title?: string;
  section_title: string;
  section_number?: string;
  content: string;
  keywords: string[];
}

/**
 * Searches the legal_statutes table for the most relevant clauses
 * using Postgres Full-Text Search.
 *
 * @param opts.jurisdiction - e.g. "Kenya", "Uganda" (default "Kenya")
 * @param opts.query        - Semantic text to search against (e.g. MOU description or obligation title)
 * @param opts.limit        - Max clauses to return (default 5)
 */
export async function searchLegalStatutes(opts: {
  jurisdiction?: string;
  act_title?: string;
  query?: string;
  limit?: number;
}): Promise<LegalStatute[]> {
  const { jurisdiction = "Kenya", act_title, query, limit = 5 } = opts;

  const params: (string | number)[] = [];

  // Base clause: always filter by jurisdiction or General
  let sql = `
    SELECT statute_id, jurisdiction, act_title, part_title, section_title, section_number, content, keywords
    FROM legal_statutes
    WHERE (jurisdiction = $1 OR jurisdiction = 'General')
  `;
  params.push(jurisdiction);

  // Optional act filter (for exact look-ups like "Data Protection Act")
  if (act_title) {
    params.push(`%${act_title}%`);
    sql += ` AND act_title ILIKE $${params.length}`;
  }

  // Full-text search if a query is provided
  if (query) {
    params.push(query);
    sql +=
      ` AND search_vector @@ plainto_tsquery('english', $${params.length})`;
    // Rank by relevance when doing a semantic search
    sql +=
      ` ORDER BY ts_rank(search_vector, plainto_tsquery('english', $${params.length})) DESC`;
  } else {
    sql += ` ORDER BY jurisdiction DESC, act_title`;
  }

  params.push(limit);
  sql += ` LIMIT $${params.length}`;

  try {
    return await queryObject<LegalStatute>(sql, params);
  } catch (_) {
    console.warn("[LegalContext] DB query failed, returning empty context:", e);
    return [];
  }
}

/**
 * Formats retrieved statutes into a clean text block for LLM injection.
 */
function formatStatutesForPrompt(statutes: LegalStatute[]): string {
  if (statutes.length === 0) {
    return "[LEGAL CONTEXT: No specific statutes found. Apply general commercial law principles.]";
  }

  let output =
    `[VERIFIED LEGAL STATUTES — You MUST ground your analysis in these and cite them specifically]\n\n`;
  for (const s of statutes) {
    output += `--- ${s.act_title} ---\n`;
    if (s.part_title) output += `Part: ${s.part_title}\n`;
    output += `${s.section_title}`;
    if (s.section_number) output += ` (${s.section_number})`;
    output += `:\n${s.content}\n\n`;
  }
  return output.trim();
}

/**
 * Primary entry point: Returns a prompt-ready legal context string
 * grounded in verified Kenyan statutes from the database.
 *
 * @param jurisdiction - The MOU's governing law field (e.g. "Kenya")
 * @param searchQuery  - Optional text to drive semantic clause retrieval
 */
export async function getLegalContextForJurisdiction(
  jurisdiction: string | undefined,
  searchQuery?: string,
): Promise<string> {
  const jurisdiction_normalized = jurisdiction?.toLowerCase().includes("kenya")
    ? "Kenya"
    : "General";

  const statutes = await searchLegalStatutes({
    jurisdiction: jurisdiction_normalized,
    query: searchQuery,
    limit: 5,
  });

  return formatStatutesForPrompt(statutes);
}
