export interface CacheOptions {
  ttlMs: number;
  maxEntries: number;
}

interface Entry<T> {
  value: T;
  expiresAt: number;
}

/** A small in-memory cache with an expiry time and a size limit. */
export class MemoryCache<T> {
  private readonly entries = new Map<string, Entry<T>>();
  private readonly loading = new Map<string, Promise<T>>();

  constructor(private readonly options: CacheOptions) {}

  get size(): number {
    return this.entries.size;
  }

  /**
   * Returns the cached value, or loads and stores it. Simultaneous requests for the
   * same key share one load. Errors and `undefined` ("not found") are not stored.
   */
  async getOrLoad(key: string, load: () => Promise<T>): Promise<T> {
    const entry = this.entries.get(key);
    if (entry && entry.expiresAt > Date.now()) return entry.value;
    this.entries.delete(key);

    const pending = this.loading.get(key);
    if (pending) return pending;

    const promise = load();
    this.loading.set(key, promise);
    try {
      const value = await promise;
      if (value !== undefined) this.store(key, value);
      return value;
    } finally {
      this.loading.delete(key);
    }
  }

  private store(key: string, value: T): void {
    const now = Date.now();
    for (const [k, entry] of this.entries) {
      if (entry.expiresAt <= now) this.entries.delete(k);
    }
    // A Map keeps insertion order, so the first key is the oldest.
    const oldest = this.entries.keys().next();
    if (this.entries.size >= this.options.maxEntries && !oldest.done) {
      this.entries.delete(oldest.value);
    }
    this.entries.set(key, { value, expiresAt: now + this.options.ttlMs });
  }
}
