import { useCallback, useEffect, useState } from 'react';

export type PageId = 'sensors' | 'decision' | 'simulation';

function parseHashToPage(): PageId {
  if (typeof window === 'undefined') return 'sensors';
  const raw = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (raw === 'decision') return 'decision';
  if (raw === 'simulation') return 'simulation';
  return 'sensors';
}

export function usePageRoute() {
  const [page, setPage] = useState<PageId>(() => parseHashToPage());

  useEffect(() => {
    const onHashChange = () => {
      setPage(parseHashToPage());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextPage: PageId) => {
    const targetHash = `#/${nextPage}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return { page, navigate };
}
