import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Product } from '../../shared/contracts';
import { featuredProductIds } from '../../server/config/featured';
import { CatalogueService } from '../../server/services/catalogueService';
import { audio, FakeProductProvider, makeProduct, mensClothing } from '../fakes';

const makeService = (products: Product[], featuredIds: string[] = []) =>
  new CatalogueService(new FakeProductProvider(products), featuredIds);
const ids = (products: readonly Product[]) => products.map((p) => p.id);

afterEach(() => void vi.restoreAllMocks());

describe('getFeatured', () => {
  const six = ['1', '2', '3', '4', '5', '6'].map((id) => makeProduct(id));

  it('returns the 5 chosen products in the chosen order', async () => {
    const service = makeService(six, ['6', '2', '4', '1', '3']);
    expect(ids(await service.getFeatured())).toEqual(['6', '2', '4', '1', '3']);
  });

  it('leaves out a chosen product that no longer exists and logs it', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(ids(await makeService(six, ['1', '99']).getFeatured())).toEqual(['1']);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('99'));
  });

  it('is configured with 5 different products', () => {
    expect(new Set(featuredProductIds).size).toBe(5);
    expect(featuredProductIds).toHaveLength(5);
  });
});

describe('search', () => {
  const service = makeService([
    makeProduct('1', { title: 'Rain Jacket', description: 'Keeps you dry.' }),
    makeProduct('2', { title: 'Speaker', description: 'Loud, for a rainy day.' }),
    makeProduct('3', { title: 'Shirt', category: mensClothing }),
  ]);

  it.each([
    ['the title, ignoring case', 'JACKET', ['1']],
    ['the description', 'loud', ['2']],
    ['the category', 'clothing', ['3']],
    ['part of a word', 'rain', ['1', '2']],
    ['every word, across different fields', 'dry  jacket', ['1']],
    ['nothing when only one word matches', 'jacket loud', []],
    ['special characters as plain text', '.*', []],
  ])('matches %s', async (_case, term, expected) => {
    expect(ids(await service.search(term))).toEqual(expected);
  });
});

describe('getCategory', () => {
  const rated = (id: string, average: number, count: number) =>
    makeProduct(id, { rating: { average, count } });

  it('puts the best 2 first and the rest after, without repeats', async () => {
    const page = await makeService([
      rated('1', 2, 10),
      rated('2', 5, 10),
      rated('3', 4, 10),
      rated('4', 3, 10),
      makeProduct('5', { category: mensClothing, rating: { average: 5, count: 999 } }),
    ]).getCategory('audio');

    expect(page.category).toEqual(audio);
    expect(ids(page.topRated)).toEqual(['2', '3']);
    expect(ids(page.others)).toEqual(['4', '1']);
  });

  it('breaks ties by review count, then ID, whatever order products arrive in', async () => {
    const products = [rated('10', 4, 50), rated('9', 4, 50), rated('1', 4, 20), rated('2', 4, 80)];

    for (const input of [products, products.toReversed()]) {
      const { topRated, others } = await makeService(input).getCategory('audio');
      expect(ids([...topRated, ...others])).toEqual(['2', '9', '10', '1']);
    }
  });

  it('handles a category with fewer than 2 products', async () => {
    const page = await makeService([rated('1', 4, 1)]).getCategory('audio');
    expect(ids(page.topRated)).toEqual(['1']);
    expect(page.others).toEqual([]);
  });

  it('reports an unknown category as not found', async () => {
    await expect(makeService([]).getCategory('toys')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
