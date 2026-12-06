import { useEffect } from 'react';
import { site } from '../data';

export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${site.siteName}` : site.siteName;
  }, [title]);
}
