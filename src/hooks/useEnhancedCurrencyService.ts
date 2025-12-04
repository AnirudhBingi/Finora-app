import { useEffect, useRef, useState } from 'react';
import { loadEnhancedCurrencyService } from '../utils/lazyServices';

type EnhancedCurrencyService = Awaited<ReturnType<typeof loadEnhancedCurrencyService>>;

const cache: { instance?: EnhancedCurrencyService } = {};

export function useEnhancedCurrencyService() {
  const [service, setService] = useState<EnhancedCurrencyService | null>(() => cache.instance ?? null);
  const initRef = useRef(false);

  useEffect(() => {
    let isMounted = true;

    const ensureService = async () => {
      if (cache.instance) {
        setService(cache.instance);
        return;
      }
      const instance = await loadEnhancedCurrencyService();
      cache.instance = instance;
      if (isMounted) {
        setService(instance);
      }
    };

    if (!initRef.current) {
      initRef.current = true;
      ensureService();
    } else if (cache.instance) {
      setService(cache.instance);
    }

    return () => {
      isMounted = false;
    };
  }, []);

  return service;
}

