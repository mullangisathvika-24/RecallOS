import { useEffect, useState } from 'react';

export type Route =
  | { name: 'dashboard' }
  | { name: 'library'; category: string | null }
  | { name: 'recall'; question: string }
  | { name: 'capture' }
  | { name: 'memory'; id: string }
  | { name: 'not-found' };

export function parseRoute(hash: string): Route {
  const [pathPart = '', query = ''] = hash.replace(/^#/, '').split('?');
  const [section, id] = pathPart.replace(/^\/+|\/+$/g, '').split('/');

  if (section === '' || section === 'dashboard') return { name: 'dashboard' };
  if (section === 'library') {
    return { name: 'library', category: new URLSearchParams(query).get('category') };
  }
  if (section === 'recall') {
    return { name: 'recall', question: new URLSearchParams(query).get('q') ?? '' };
  }
  if (section === 'new') return { name: 'capture' };
  if (section === 'memories' && id) return { name: 'memory', id: decodeURIComponent(id) };
  return { name: 'not-found' };
}

export function navigate(path: string) {
  window.location.hash = path;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash));

  useEffect(() => {
    const onChange = () => {
      setRoute(parseRoute(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return route;
}
