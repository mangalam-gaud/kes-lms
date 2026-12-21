import { useEffect, useState } from 'react';

export function useSidebarCollapsed(): boolean {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('kes_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const onCollapse = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      if (typeof custom.detail === 'boolean') {
        setCollapsed(custom.detail);
      }
    };
    window.addEventListener('kes:sidebar-collapsed', onCollapse);
    return () => window.removeEventListener('kes:sidebar-collapsed', onCollapse);
  }, []);

  return collapsed;
}
