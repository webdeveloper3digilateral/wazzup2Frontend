const DEFAULT_TTL_MS = 60 * 1000;

// Simple in-memory cache with TTL.
// NOTE: This is per-process (not shared across multiple server instances).
class TTLCache {
  constructor({ defaultTtlMs = DEFAULT_TTL_MS, maxEntries = 5000 } = {}) {
    this.defaultTtlMs = defaultTtlMs;
    this.maxEntries = maxEntries;
    /** @type {Map<string, { value: any, expiresAt: number }>} */
    this.store = new Map();
  }

  _now() {
    return Date.now();
  }

  _isExpired(entry) {
    return !entry || entry.expiresAt <= this._now();
  }

  _pruneIfNeeded() {
    if (this.store.size <= this.maxEntries) return;
    // Remove expired first
    for (const [k, v] of this.store.entries()) {
      if (this._isExpired(v)) this.store.delete(k);
    }
    // If still too large, delete oldest roughly (Map insertion order)
    while (this.store.size > this.maxEntries) {
      const firstKey = this.store.keys().next().value;
      if (!firstKey) break;
      this.store.delete(firstKey);
    }
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (this._isExpired(entry)) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key, value, ttlMs = this.defaultTtlMs) {
    this._pruneIfNeeded();
    const expiresAt = this._now() + (ttlMs ?? this.defaultTtlMs);
    this.store.set(key, { value, expiresAt });
    return value;
  }

  del(key) {
    this.store.delete(key);
  }

  // Delete all keys that start with prefix
  delByPrefix(prefix) {
    for (const k of this.store.keys()) {
      if (k.startsWith(prefix)) this.store.delete(k);
    }
  }

  clear() {
    this.store.clear();
  }
}

const cache = new TTLCache({ defaultTtlMs: DEFAULT_TTL_MS, maxEntries: 5000 });

function stableStringify(obj) {
  // Deterministic key for query params.
  // Avoid circular refs; req.query/params are usually safe.
  return JSON.stringify(obj, Object.keys(obj || {}).sort());
}

function makeCacheKey({ route, adminId, dbType, params, query }) {
   const { dbType: _removed, ...cleanQuery } = query || {};
  return `${route}|dbType=${dbType}|adminId=${adminId ?? ""}|${stableStringify({ params, query })}`;
}

/**
 * Wrap async fetch with cache.
 * @param {object} opts
 * @param {string} opts.key
 * @param {number} [opts.ttlMs]
 * @param {() => Promise<any>} opts.fetcher
 */
async function cacheFetch({ key, ttlMs, fetcher }) {
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  const value = await fetcher();
  cache.set(key, value, ttlMs);
  return value;
}

module.exports = {
  cache,
  cacheFetch,
  makeCacheKey,
};

