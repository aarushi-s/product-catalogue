import { act, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeProduct } from '../fixtures';
import { fail, ok, renderSite } from './renderSite';

const results = '/api/products?q=rain%20jacket';
const found = ok({ items: [makeProduct('1', { title: 'Rain Jacket' })] });
const home = { '/api/products/featured': ok({ items: [] }) };
const searchBox = () => screen.getByRole('searchbox', { name: 'Search products' });

afterEach(() => void vi.unstubAllGlobals());

describe('search', () => {
  it('runs when the button is clicked, and not while typing', async () => {
    const { user, requests, address } = renderSite('/', { ...home, [results]: found });

    await user.type(searchBox(), 'rain jacket');
    expect(requests()).toEqual(['/api/products/featured']);

    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('link', { name: /Rain Jacket/ })).toBeInTheDocument();
    expect(screen.getByText('1 product matches “rain jacket”')).toBeInTheDocument();
    expect(requests()).toEqual(['/api/products/featured', results]);
    expect(address()).toBe('/search?q=rain+jacket');
  });

  it('runs when Enter is pressed', async () => {
    const { user } = renderSite('/', { ...home, [results]: found });
    await user.type(searchBox(), 'rain jacket{Enter}');
    expect(await screen.findByRole('link', { name: /Rain Jacket/ })).toBeInTheDocument();
  });

  it('works from a shared link, and follows the Back button', async () => {
    const { user, goBack } = renderSite('/search?q=rain+jacket', {
      [results]: found,
      '/api/products?q=hat': ok({ items: [] }),
    });
    expect(await screen.findByRole('link', { name: /Rain Jacket/ })).toBeInTheDocument();
    expect(searchBox()).toHaveValue('rain jacket');

    await user.clear(searchBox());
    await user.type(searchBox(), 'hat{Enter}');
    expect(await screen.findByText('No products found')).toBeInTheDocument();

    await act(goBack);
    await waitFor(() => expect(searchBox()).toHaveValue('rain jacket'));
    expect(await screen.findByRole('link', { name: /Rain Jacket/ })).toBeInTheDocument();
  });

  it('says when nothing matches', async () => {
    renderSite('/search?q=zzz', { '/api/products?q=zzz': ok({ items: [] }) });
    expect(await screen.findByText('No products found')).toBeInTheDocument();
    expect(screen.getByText(/Nothing matches “zzz”/)).toBeInTheDocument();
  });

  it('asks for a term when the search is blank, without calling the backend', async () => {
    const { user, requests } = renderSite('/', home);
    await user.type(searchBox(), '   {Enter}');
    expect(await screen.findByText('Enter a search term')).toBeInTheDocument();
    expect(requests()).toEqual(['/api/products/featured']);
  });

  it('shows an error when the search fails, and keeps the term', async () => {
    renderSite('/search?q=hat', { '/api/products?q=hat': fail(503, 'CATALOGUE_UNAVAILABLE') });
    expect(await screen.findByRole('alert')).toHaveTextContent('Try again shortly.');
    expect(searchBox()).toHaveValue('hat');
  });
});
