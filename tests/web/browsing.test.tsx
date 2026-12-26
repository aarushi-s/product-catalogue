import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { audio, makeProduct, mensClothing } from '../fixtures';
import { fail, ok, renderSite } from './renderSite';

const speaker = makeProduct('7', {
  title: 'Speaker',
  description: 'Loud and clear.',
  price: { amount: 1234.5, currency: 'USD' },
  rating: { average: 4.7, count: 500 },
});

afterEach(() => void vi.unstubAllGlobals());

/** The product names in a list, in display order. */
const titlesIn = (list: HTMLElement) =>
  within(list)
    .getAllByRole('link')
    .map((link) => link.textContent?.match(/^Product \w+|^Speaker/)?.[0]);

describe('home page', () => {
  it('shows the 5 featured products in the order given', async () => {
    const items = ['5', '3', '1', '4', '2'].map((id) => makeProduct(id));
    renderSite('/', { '/api/products/featured': ok({ items }) });

    expect(screen.getByText('Loading…')).toBeInTheDocument();
    const list = await screen.findByRole('list', { name: 'Top rated products' });
    expect(titlesIn(list)).toEqual(['5', '3', '1', '4', '2'].map((id) => `Product ${id}`));
    expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
  });

  it('shows the image, price and rating, and opens the details when clicked', async () => {
    const { user, address } = renderSite('/', {
      '/api/products/featured': ok({ items: [speaker] }),
      '/api/products/7': ok(speaker),
    });
    const tile = await screen.findByRole('link', { name: /Speaker/ });

    expect(tile.querySelector('img')).toHaveAttribute('src', '/api/products/7/image');
    expect(tile).toHaveTextContent('$1,234.50');
    expect(tile).toHaveTextContent('Rated 4.7 out of 5 from 500 reviews');

    await user.click(tile);
    expect(address()).toBe('/products/7');
    expect(await screen.findByRole('heading', { name: 'Speaker' })).toBeInTheDocument();
  });

  it('shows an error, then recovers when the customer tries again', async () => {
    const path = '/api/products/featured';
    const { user, setReply } = renderSite('/', { [path]: fail(503, 'CATALOGUE_UNAVAILABLE') });
    expect(await screen.findByRole('alert')).toHaveTextContent('Try again shortly.');

    setReply(path, ok({ items: [speaker] }));
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('link', { name: /Speaker/ })).toBeInTheDocument();
  });

  it('replaces an image that fails to load', async () => {
    renderSite('/', { '/api/products/featured': ok({ items: [speaker] }) });
    const tile = await screen.findByRole('link', { name: /Speaker/ });
    fireEvent.error(tile.querySelector('img')!);
    expect(tile).toHaveTextContent('No image');
  });
});

describe('category page', () => {
  const page = {
    category: audio,
    topRated: [makeProduct('9'), makeProduct('2')],
    others: [makeProduct('4'), makeProduct('1')],
  };

  it('opens from the menu, with top rated products first and the rest after', async () => {
    const { user } = renderSite('/', {
      '/api/products/featured': ok({ items: [] }),
      '/api/categories/audio': ok(page),
    });
    const link = await screen.findByRole('link', { name: 'Audio' });
    await user.click(link);

    expect(await screen.findByRole('heading', { level: 1, name: 'Audio' })).toBeInTheDocument();
    expect(link).toHaveAttribute('aria-current', 'page');
    const lists = within(screen.getByRole('main')).getAllByRole('list');
    expect(lists.map((list) => list.getAttribute('aria-label'))).toEqual([
      'Top rated',
      'More in this category',
    ]);
    expect(lists.flatMap(titlesIn)).toEqual(['Product 9', 'Product 2', 'Product 4', 'Product 1']);
  });

  it('says when a category is empty', async () => {
    renderSite('/categories/audio', {
      '/api/categories/audio': ok({ category: audio, topRated: [], others: [] }),
    });
    expect(await screen.findByText('Nothing in this category yet')).toBeInTheDocument();
  });

  it('says when a category does not exist', async () => {
    renderSite('/categories/toys', { '/api/categories/toys': fail(404, 'NOT_FOUND') });
    expect(await screen.findByText('We could not find that')).toBeInTheDocument();
  });

  it('ignores a slow reply for a category the customer has left', async () => {
    let replyLate = (_response: Response) => {};
    const { user } = renderSite('/categories/audio', {
      '/api/categories/audio': () => new Promise<Response>((resolve) => (replyLate = resolve)),
      '/api/categories/mens-clothing': ok({ ...page, category: mensClothing }),
    });
    await user.click(await screen.findByRole('link', { name: "Men's Clothing" }));
    await screen.findByRole('heading', { level: 1, name: "Men's Clothing" });

    await act(async () => replyLate(Response.json(page)));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent("Men's Clothing");
  });
});

describe('product page', () => {
  it('shows every detail and an Enquire button', async () => {
    const { user } = renderSite('/products/7', { '/api/products/7': ok(speaker) });
    expect(await screen.findByRole('heading', { name: 'Speaker' })).toBeInTheDocument();

    const main = within(screen.getByRole('main'));
    expect(main.getByRole('img', { name: 'Speaker' })).toHaveAttribute('src', speaker.imageUrl);
    expect(main.getByRole('link', { name: 'Audio' })).toHaveAttribute('href', '/categories/audio');
    expect(main.getByText('Loud and clear.')).toBeInTheDocument();
    expect(main.getByText('$1,234.50')).toBeInTheDocument();
    expect(main.getByText('Rated 4.7 out of 5 from 500 reviews')).toBeInTheDocument();
    expect(document.title).toContain('Speaker');

    await user.click(main.getByRole('button', { name: 'Enquire' }));
    expect(main.getByRole('heading', { name: 'Enquire about this product' })).toHaveFocus();
  });

  it.each([
    ['missing', '999', fail(404, 'NOT_FOUND')],
    ['invalid', 'a.b', fail(400, 'VALIDATION_FAILED')],
  ])('says when the product ID is %s', async (_case, id, reply) => {
    renderSite(`/products/${id}`, { [`/api/products/${id}`]: reply });
    expect(await screen.findByText('We could not find that')).toBeInTheDocument();
    expect(document.title).toContain('Page not found');
  });

  it.each([
    ['the catalogue is down', fail(503, 'CATALOGUE_UNAVAILABLE')],
    ['the reply is not JSON', () => new Response('<html>', { status: 502 })],
    ['the server cannot be reached', () => Promise.reject(new TypeError('Failed to fetch'))],
  ])('shows an error when %s', async (_case, reply) => {
    renderSite('/products/7', { '/api/products/7': reply });
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Something went wrong');
    expect(alert).not.toHaveTextContent(/fetch|JSON|html/);
  });
});

describe('around the site', () => {
  it('keeps the page usable when the category menu fails', async () => {
    renderSite('/', {
      '/api/categories': fail(503, 'CATALOGUE_UNAVAILABLE'),
      '/api/products/featured': ok({ items: [speaker] }),
    });
    expect(await screen.findByText(/Categories could not be loaded/)).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /Speaker/ })).toBeInTheDocument();
  });

  it('shows a not found page for an unknown address', async () => {
    renderSite('/nope', {});
    expect(await screen.findByText('We could not find that')).toBeInTheDocument();
  });

  it('moves focus to the new page after navigation', async () => {
    const { user } = renderSite('/', {
      '/api/products/featured': ok({ items: [speaker] }),
      '/api/products/7': ok(speaker),
    });
    await user.click(await screen.findByRole('link', { name: /Speaker/ }));
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus());
  });
});
