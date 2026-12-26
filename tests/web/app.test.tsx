import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { App } from '../../web/App';

it('renders the app', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Product Catalogue' })).toBeInTheDocument();
});
