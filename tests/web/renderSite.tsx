import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { vi } from 'vitest';
import type { ErrorCode } from '../../shared/contracts';
import { routes } from '../../web/App';
import { audio, mensClothing } from '../fixtures';

type Reply = () => Response | Promise<Response>;

export const ok = (body: unknown, status = 200): Reply => () => Response.json(body, { status });
export const fail = (
  status: number,
  code: ErrorCode,
  message = 'Try again shortly.',
  fields?: Record<string, string>,
): Reply => () => Response.json({ error: { code, message, fields } }, { status });

/**
 * Renders the whole site at an address, with replies for the backend paths it needs.
 * Paths that are not GET start with the method, as in "POST /api/enquiries".
 * Any other request fails, including one to another website.
 */
export function renderSite(address: string, replies: Record<string, Reply>) {
  const backend: Record<string, Reply> = {
    '/api/categories': ok({ items: [audio, mensClothing] }),
    ...replies,
  };
  const requests: string[] = [];
  const bodies: unknown[] = [];
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const path = init?.method ? `${init.method} ${url}` : url;
    requests.push(path);
    if (init?.body) bodies.push(JSON.parse(String(init.body)));
    const reply = backend[path];
    if (!reply) throw new Error(`Unexpected request: ${path}`);
    return reply();
  });

  const router = createMemoryRouter(routes, { initialEntries: [address] });
  render(<RouterProvider router={router} />);
  return {
    user: userEvent.setup(),
    /** Requests so far, leaving out the category menu. */
    requests: () => requests.filter((url) => url !== '/api/categories'),
    /** The JSON sent with each request that had a body. */
    bodies,
    address: () => router.state.location.pathname + router.state.location.search,
    goBack: () => router.navigate(-1),
    /** Changes a reply, for example to recover from a failure. */
    setReply: (path: string, reply: Reply) => void (backend[path] = reply),
  };
}
