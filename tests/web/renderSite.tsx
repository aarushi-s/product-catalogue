import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { vi } from 'vitest';
import type { ErrorCode } from '../../shared/contracts';
import { routes } from '../../web/App';
import { audio, mensClothing } from '../fixtures';

type Reply = () => Response | Promise<Response>;

export const ok = (body: unknown): Reply => () => Response.json(body);
export const fail = (status: number, code: ErrorCode, message = 'Try again shortly.'): Reply =>
  () => Response.json({ error: { code, message } }, { status });

/**
 * Renders the whole site at an address, with replies for the backend paths it needs.
 * Any other request fails the test, including one to another website.
 */
export function renderSite(address: string, replies: Record<string, Reply>) {
  const backend: Record<string, Reply> = {
    '/api/categories': ok({ items: [audio, mensClothing] }),
    ...replies,
  };
  const requests: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    requests.push(url);
    const reply = backend[url];
    if (!reply) throw new Error(`Unexpected request: ${url}`);
    return reply();
  });

  const router = createMemoryRouter(routes, { initialEntries: [address] });
  render(<RouterProvider router={router} />);
  return {
    user: userEvent.setup(),
    /** Requests so far, leaving out the category menu. */
    requests: () => requests.filter((url) => url !== '/api/categories'),
    address: () => router.state.location.pathname + router.state.location.search,
    goBack: () => router.navigate(-1),
    /** Changes a reply, for example to recover from a failure. */
    setReply: (path: string, reply: Reply) => void (backend[path] = reply),
  };
}
