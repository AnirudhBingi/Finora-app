import { useEffect, useRef, useState } from 'react';
import { loadNotificationService } from '../utils/lazyServices';

type NotificationService = Awaited<ReturnType<typeof loadNotificationService>>;

const notificationServiceCache: { instance?: NotificationService } = {};

export function useNotificationService() {
  const [service, setService] = useState<NotificationService | null>(
    () => notificationServiceCache.instance ?? null
  );
  const initializedRef = useRef(false);

  useEffect(() => {
    let isMounted = true;

    async function ensureService() {
      if (notificationServiceCache.instance) {
        setService(notificationServiceCache.instance);
        return;
      }
      const instance = await loadNotificationService();
      notificationServiceCache.instance = instance;
      if (isMounted) {
        setService(instance);
      }
    }

    if (!initializedRef.current) {
      initializedRef.current = true;
      ensureService();
    } else if (notificationServiceCache.instance) {
      setService(notificationServiceCache.instance);
    }

    return () => {
      isMounted = false;
    };
  }, []);

  return service;
}

