import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeProduct } from '../fixtures';
import { fail, ok, renderSite } from './renderSite';

const speaker = makeProduct('7', { title: 'Speaker' });
const endpoint = 'POST /api/enquiries';
const accepted = ok({ reference: 'ENQ-123' }, 201);

afterEach(() => void vi.unstubAllGlobals());

async function openForm(reply = accepted) {
  const site = renderSite('/products/7', {
    '/api/products/7': ok(speaker),
    '/api/products/featured': ok({ items: [speaker] }),
    [endpoint]: reply,
  });
  await site.user.click(await screen.findByRole('button', { name: 'Enquire' }));
  return site;
}
type Site = Awaited<ReturnType<typeof openForm>>;

const field = (name: string | RegExp) => screen.getByRole('textbox', { name });
const send = () => screen.getByRole('button', { name: 'Send enquiry' });

async function fillIn(user: Site['user'], details: Record<string, string> = {}) {
  const values = { Name: 'Sam Lee', Email: 'sam@example.com', ...details };
  for (const [name, value] of Object.entries(values)) {
    if (value) await user.type(field(new RegExp(`^${name}`)), value);
  }
}

describe('sending an enquiry', () => {
  it('sends the details, then thanks the customer and leads back to the catalogue', async () => {
    const { user, bodies, address } = await openForm();
    expect(within(screen.getByRole('region', { name: 'Enquiry' })).getByText(/Speaker, \$10\.00/)).toBeInTheDocument();
    expect(screen.queryByText('Thank you')).not.toBeInTheDocument();

    await fillIn(user, { Phone: '020 7946 0000', Message: 'Is it in stock?' });
    await user.click(send());

    expect(await screen.findByRole('heading', { name: 'Thank you' })).toHaveFocus();
    expect(screen.getByText(/Your enquiry about Speaker/)).toHaveTextContent('sam@example.com');
    expect(screen.getByText(/ENQ-123/)).toBeInTheDocument();
    expect(bodies).toEqual([
      {
        productId: '7',
        name: 'Sam Lee',
        email: 'sam@example.com',
        phone: '020 7946 0000',
        message: 'Is it in stock?',
      },
    ]);

    await user.click(screen.getByRole('link', { name: 'Back to the catalogue' }));
    expect(address()).toBe('/');
  });

  it('works with the keyboard alone, and leaves out blank optional details', async () => {
    const { user, bodies } = await openForm();
    await user.tab();
    await user.keyboard('Sam Lee');
    await user.tab();
    await user.keyboard('sam@example.com{Enter}');

    expect(await screen.findByText('Thank you')).toBeInTheDocument();
    expect(bodies).toEqual([{ productId: '7', name: 'Sam Lee', email: 'sam@example.com' }]);
  });

  it('sends once however often the button is clicked, and shows progress', async () => {
    let finish = (_response: Response) => {};
    const { user, bodies } = await openForm(() => new Promise((resolve) => (finish = resolve)));
    await fillIn(user);
    await user.tripleClick(send());

    const button = screen.getByRole('button', { name: 'Sending…' });
    expect(button).toBeDisabled();
    expect(field('Name')).toBeDisabled();
    await user.click(button);
    expect(bodies).toHaveLength(1);
    expect(screen.queryByText('Thank you')).not.toBeInTheDocument();

    finish(Response.json({ reference: 'ENQ-123' }, { status: 201 }));
    expect(await screen.findByText('Thank you')).toBeInTheDocument();
  });
});

describe('checking the details first', () => {
  it.each([
    ['Name', { Name: '' }, 'Enter your name'],
    ['Email', { Email: '' }, 'Enter your email'],
    ['Email', { Email: 'sam@' }, 'Enter a valid email'],
    ['Phone (optional)', { Phone: 'call me' }, 'Enter a valid phone number'],
  ])('explains a problem with %s and sends nothing (%o)', async (label, details, message) => {
    const { user, bodies } = await openForm();
    await fillIn(user, details);
    await user.click(send());

    expect(field(label)).toHaveAccessibleDescription(message);
    expect(field(label)).toBeInvalid();
    expect(field(label)).toHaveFocus();
    expect(bodies).toEqual([]);
  });

  it('reports every problem at once, starting with the first field', async () => {
    const { user } = await openForm();
    await user.click(send());
    expect(screen.getByText('Enter your name')).toBeInTheDocument();
    expect(screen.getByText('Enter your email')).toBeInTheDocument();
    expect(field('Name')).toHaveFocus();
  });
});

describe('when the backend refuses', () => {
  it('shows its message beside the field it is about', async () => {
    const { user } = await openForm(
      fail(400, 'VALIDATION_FAILED', 'Please check the details you entered.', {
        email: 'We cannot reply to that address',
      }),
    );
    await fillIn(user);
    await user.click(send());

    await waitFor(() =>
      expect(field('Email')).toHaveAccessibleDescription('We cannot reply to that address'),
    );
    expect(field('Email')).toHaveFocus();
    expect(screen.queryByText('Thank you')).not.toBeInTheDocument();
  });

  it.each([
    ['the product is gone', fail(404, 'NOT_FOUND', 'No such product.'), 'No such product.'],
    ['the email fails', fail(502, 'EMAIL_FAILED', 'Not sent.'), 'Not sent.'],
    ['there are too many', fail(429, 'RATE_LIMITED', 'Too many.'), 'Too many.'],
    ['the connection drops', () => Promise.reject(new TypeError('x')), 'could not confirm'],
    ['it answers 200, not 201', ok({ reference: 'ENQ-123' }), 'could not confirm'],
  ])('explains when %s, and never says thank you', async (_case, reply, message) => {
    const { user } = await openForm(reply);
    await fillIn(user);
    await user.click(send());

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(message);
    expect(alert).toHaveFocus();
    expect(screen.queryByText('Thank you')).not.toBeInTheDocument();
  });

  it('keeps everything the customer typed, so they can try again', async () => {
    const { user, setReply, bodies } = await openForm(fail(502, 'EMAIL_FAILED'));
    await fillIn(user, { Phone: '020 7946 0000', Message: 'Hello' });
    await user.click(send());
    await screen.findByRole('alert');

    expect(field('Name')).toHaveValue('Sam Lee');
    expect(field('Email')).toHaveValue('sam@example.com');
    expect(field(/^Phone/)).toHaveValue('020 7946 0000');
    expect(field(/^Message/)).toHaveValue('Hello');

    setReply(endpoint, accepted);
    await user.click(send());
    expect(await screen.findByText('Thank you')).toBeInTheDocument();
    expect(bodies[1]).toEqual(bodies[0]);
  });
});
