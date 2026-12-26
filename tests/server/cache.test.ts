import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryCache } from '../../server/cache';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const makeCache = () => new MemoryCache<string | undefined>({ ttlMs: 1000, maxEntries: 2 });

describe('MemoryCache', () => {
  it('loads on a miss and reuses the value on a hit', async () => {
    const cache = makeCache();
    const load = vi.fn(async () => 'value');

    expect(await cache.getOrLoad('a', load)).toBe('value');
    expect(await cache.getOrLoad('a', load)).toBe('value');
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('loads again once the entry expires', async () => {
    const cache = makeCache();
    const load = vi.fn(async () => 'value');
    await cache.getOrLoad('a', load);

    vi.advanceTimersByTime(999);
    await cache.getOrLoad('a', load);
    expect(load).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1);
    await cache.getOrLoad('a', load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('removes expired entries when another is stored', async () => {
    const cache = makeCache();
    await cache.getOrLoad('a', async () => 'A');
    vi.advanceTimersByTime(1000);
    await cache.getOrLoad('b', async () => 'B');

    expect(cache.size).toBe(1);
  });

  it('drops the oldest entry when full', async () => {
    const cache = makeCache();
    for (const key of ['a', 'b', 'c']) await cache.getOrLoad(key, async () => key);
    expect(cache.size).toBe(2);

    const reload = vi.fn(async () => 'reloaded');
    expect(await cache.getOrLoad('b', reload)).toBe('b');
    expect(await cache.getOrLoad('c', reload)).toBe('c');
    expect(await cache.getOrLoad('a', reload)).toBe('reloaded');
  });

  it('shares one load between simultaneous requests for the same key', async () => {
    const cache = makeCache();
    const load = vi.fn(async () => 'value');

    const values = await Promise.all([1, 2, 3].map(() => cache.getOrLoad('a', load)));
    expect(values).toEqual(['value', 'value', 'value']);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('gives a failure to everyone waiting, then tries again next time', async () => {
    const cache = makeCache();
    const load = vi.fn(async () => 'recovered').mockRejectedValueOnce(new Error('down'));

    const results = await Promise.allSettled([
      cache.getOrLoad('a', load),
      cache.getOrLoad('a', load),
    ]);
    expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected']);
    expect(await cache.getOrLoad('a', load)).toBe('recovered');
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('does not store undefined', async () => {
    const cache = makeCache();
    await cache.getOrLoad('missing', async () => undefined);
    expect(cache.size).toBe(0);
  });
});
