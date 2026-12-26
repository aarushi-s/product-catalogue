import type { RouteObject } from 'react-router-dom';
import { Layout } from './components/Layout';
import { StatusMessage } from './components/StatusMessage';
import { CategoryPage } from './pages/CategoryPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProductPage } from './pages/ProductPage';
import { SearchPage } from './pages/SearchPage';

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      {
        // Catches a page that crashes, while the header stays usable.
        errorElement: (
          <StatusMessage title="Something went wrong" isError>
            <p>Please reload the page or try another one.</p>
          </StatusMessage>
        ),
        children: [
          { path: '/', element: <HomePage /> },
          { path: '/categories/:slug', element: <CategoryPage /> },
          { path: '/search', element: <SearchPage /> },
          { path: '/products/:id', element: <ProductPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
