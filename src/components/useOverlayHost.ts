import { useEffect, useState } from 'react';

// Полноэкранный браузер показывает только потомков активного элемента.
export function useOverlayHost() {
  const [host, setHost] = useState<Element | null>(null);
  useEffect(() => {
    const sync = () => setHost(document.fullscreenElement ?? document.querySelector('.campus-map[data-expanded="true"]'));
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-expanded'] });
    document.addEventListener('fullscreenchange', sync);
    sync();
    return () => {
      observer.disconnect();
      document.removeEventListener('fullscreenchange', sync);
    };
  }, []);
  return host;
}
