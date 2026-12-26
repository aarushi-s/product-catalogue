import { useEffect, useRef } from 'react';
import { Form, useSearchParams } from 'react-router-dom';

/**
 * A plain form that leads to /search?q=..., so the button and Enter both work,
 * nothing is sent while typing, and a search can be bookmarked or shared.
 */
export function SearchBar() {
  const [params] = useSearchParams();
  const term = params.get('q') ?? '';
  const input = useRef<HTMLInputElement>(null);

  // Keep the box in step with the address, for example after pressing Back.
  useEffect(() => {
    if (input.current) input.current.value = term;
  }, [term]);

  return (
    <Form action="/search" role="search" className="flex w-full gap-2 sm:max-w-md">
      <input
        ref={input}
        type="search"
        name="q"
        defaultValue={term}
        maxLength={100}
        aria-label="Search products"
        placeholder="Search products"
        className="min-h-11 min-w-0 grow rounded-control border border-muted bg-surface px-3"
      />
      <button type="submit" className="button">
        Search
      </button>
    </Form>
  );
}
