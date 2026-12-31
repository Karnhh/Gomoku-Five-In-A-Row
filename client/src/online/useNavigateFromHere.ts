// Going on to another page after waiting for the server.
import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { NavigateOptions } from 'react-router-dom';

/** Leads to another page, unless the visitor has turned to something else in the meantime: a page, or a game here. */
export function useNavigateFromHere(): (to: string, options?: NavigateOptions) => void {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const isShown = useRef(false);
  useEffect(() => {
    isShown.current = true;
    return () => {
      isShown.current = false;
    };
  }, []);
  return (to, options) => {
    // the address changes at once, but this page stays until the next one is ready
    const { location } = window;
    if (isShown.current && location.pathname === pathname && location.search === search) void navigate(to, options);
  };
}
