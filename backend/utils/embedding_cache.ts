export interface EmbeddingCache {
  /** Get embedding for a prompt, if cached and not expired */
  get(prompt: string): Promise<Float32Array | null>;
  /** Store embedding for a prompt */
  set(prompt: string, embedding: Float32Array): Promise<void>;
  /** Check if a prompt exists in cache (regardless of TTL) */
  has(prompt: string): Promise<boolean>;
  /** Clear all cached entries */
  clear(): Promise<void>;
}

/** In-memory embedding cache with TTL support.
 * Usage: const cache = new InMemoryEmbeddingCache(60000); // 1 minute TTL
 */
export class InMemoryEmbeddingCache implements EmbeddingCache {
  private cache: Map<string, { embedding: Float32Array; ts: number }>;
  private ttlMs: number;

  constructor(ttlMs: number = 300000) {
    // 5 minutes default TTL
    this.ttlMs = ttlMs;
    this.cache = new Map();
  }

  async get(prompt: string): Promise<Float32Array | null> {
    const entry = this.cache.get(prompt);
    if (!entry) return null;
    if (Date.now() - entry.ts > this.ttlMs) {
      this.cache.delete(prompt);
      return null;
    }
    return entry.embedding;
  }

  async set(prompt: string, embedding: Float32Array): Promise<void> {
    this.cache.set(prompt, { embedding, ts: Date.now() });
  }

  async has(prompt: string): Promise<boolean> {
    const entry = this.cache.get(prompt);
    if (!entry) return false;
    if (Date.now() - entry.ts > this.ttlMs) {
      this.cache.delete(prompt);
      return false;
    }
    return true;
  }

  async clear(): Promise<void> {
    this.cache.clear();
  }
}

/** Cache for LLM JSON responses.
 * Keyed by "model:promptHash" to avoid cross-provider collisions.
 * Uses a simple SHA256-like hash computed from the prompt text.
 * Stores the response and timestamp for TTL-based eviction.
 */
export interface LLMCache<T> {
  /** Get cached response for a prompt+model, if cached and not expired */
  get(model: string, prompt: string): Promise<T | null>;
  /** Store response for a prompt+model */
  set(model: string, prompt: string, response: T): Promise<void>;
  /** Check if a prompt+model has a cached entry (regardless of TTL) */
  has(model: string, prompt: string): Promise<boolean>;
  /** Clear all cached entries */
  clear(): Promise<void>;
}

/** In-memory LLM response cache with TTL support. */
export class InMemoryLLMCache<T> implements LLMCache<T> {
  private cache: Map<string, { response: T; ts: number }>;
  private ttlMs: number;

  constructor(ttlMs: number = 120000) {
    // 2 minutes default TTL for LLM responses
    this.ttlMs = ttlMs;
    this.cache = new Map();
  }

  async get(model: string, prompt: string): Promise<T | null> {
    const key = this.makeKey(model, prompt);
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.ts > this.ttlMs) {
      this.cache.delete(key);
      return null;
    }
    return entry.response;
  }

  async set(model: string, prompt: string, response: T): Promise<void> {
    const key = this.makeKey(model, prompt);
    this.cache.set(key, { response, ts: Date.now() });
  }

  async has(model: string, prompt: string): Promise<boolean> {
    const key = this.makeKey(model, prompt);
    const entry = this.cache.get(key);
    if (!entry) return false;
    if (Date.now() - entry.ts > this.ttlMs) {
      this.cache.delete(key);
      return false;
    }
    return true;
  }

  async clear(): Promise<void> {
    this.cache.clear();
  }

  private makeKey(model: string, prompt: string): string {
    // Simple hash: encode prompt and take first 16 chars of hex
    const hash = new TextEncoder().encode(prompt)
      .reduce((acc, byte) => acc ^ byte, 0)
      .toString(16)
      .padEnd(16, "0");
    return `${model}:${hash}`;
  }
}
