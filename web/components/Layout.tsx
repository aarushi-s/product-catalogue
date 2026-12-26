import { useEffect, useRef } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { Header } from './Header';

/** The frame around every page. */
export function Layout() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);

  // After a page change, move keyboard and screen reader users to the new content.
  useEffect(() => {
    if (previousPath.current !== pathname) main.current?.focus();
    previousPath.current = pathname;
  }, [pathname]);

  return (
    <>
      <a href="#main" className="button sr-only focus:not-sr-only focus:absolute focus:m-2">
        Skip to content
      </a>
      <Header />
      <main
        id="main"
        ref={main}
        tabIndex={-1}
        className="mx-auto max-w-page px-4 py-8 outline-none sm:py-10"
      >
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  );
}
