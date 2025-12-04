/**
 * Shared utilities for Advanced Features services
 */

import type { TelemetrySnapshot } from './types';

export const noop = (): void => undefined;
export const asyncVoid = async (): Promise<void> => undefined;

export const createTempId = (prefix: string) => `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

export const createTelemetry = () => {
  const subscribers = new Set<(snapshot: TelemetrySnapshot) => void>();
  const sessions = new Map<string, { screenViews: string[] }>();

  const snapshot: TelemetrySnapshot = {
    session: {
      currentSessionId: null,
      lastScreen: undefined,
    },
    eventBuffer: {
      queueSize: 0,
    },
    intentCounts: {},
    llmFallbacks: 0,
    guardrailTriggers: {},
  };

  const cloneSnapshot = (): TelemetrySnapshot => ({
    session: { ...snapshot.session },
    eventBuffer: { ...snapshot.eventBuffer },
    intentCounts: { ...snapshot.intentCounts },
    llmFallbacks: snapshot.llmFallbacks,
    guardrailTriggers: { ...snapshot.guardrailTriggers },
  });

  const notify = () => {
    const current = cloneSnapshot();
    subscribers.forEach((listener) => {
      try {
        listener(current);
      } catch (error) {
        console.warn('telemetry listener failed', error);
      }
    });
  };

  const ensureSession = () => {
    if (!snapshot.session.currentSessionId) {
      snapshot.session.currentSessionId = `session_${Date.now()}`;
    }
    if (!sessions.has(snapshot.session.currentSessionId)) {
      sessions.set(snapshot.session.currentSessionId, { screenViews: [] });
    }
    return sessions.get(snapshot.session.currentSessionId)!;
  };

  const recordScreenView = (screen: string) => {
    const session = ensureSession();
    snapshot.session.lastScreen = screen;
    session.screenViews = [...session.screenViews, screen].slice(-50);
  };

  const bumpEventBuffer = () => {
    snapshot.eventBuffer.queueSize = Math.min(snapshot.eventBuffer.queueSize + 1, 500);
  };

  return {
    trackScreenView: async (screen: string, _userId?: string) => {
      recordScreenView(screen);
      notify();
    },
    trackEvent: async (_event: string, _payload?: Record<string, unknown>) => {
      bumpEventBuffer();
      notify();
    },
    trackError: async (_error: string, _payload?: Record<string, unknown>) => {
      bumpEventBuffer();
      notify();
    },
    recordMetric: async (_name: string, _value: number) => {
      notify();
    },
    getSnapshot: () => cloneSnapshot(),
    subscribe(listener: (snapshot: TelemetrySnapshot) => void) {
      subscribers.add(listener);
      try {
        listener(cloneSnapshot());
      } catch (error) {
        console.warn('telemetry listener failed on subscribe', error);
      }
      return () => subscribers.delete(listener);
    },
    sessions: {
      async getAll() {
        const result: Record<string, { screenViews: string[] }> = {};
        sessions.forEach((value, key) => {
          result[key] = { screenViews: [...value.screenViews] };
        });
        return result;
      },
      start(sessionId?: string) {
        snapshot.session.currentSessionId = sessionId ?? `session_${Date.now()}`;
        ensureSession();
        notify();
        return snapshot.session.currentSessionId;
      },
      end(sessionId?: string) {
        if (sessionId && sessions.has(sessionId)) {
          sessions.delete(sessionId);
        }
        if (!sessionId || snapshot.session.currentSessionId === sessionId) {
          snapshot.session.currentSessionId = null;
          snapshot.session.lastScreen = undefined;
        }
        notify();
      },
    },
  };
};

export const validationResult = (
  isValid: boolean,
  key?: string,
  message?: string
): { isValid: boolean; errors: string[]; firstError?: string; error?: string } => ({
  isValid,
  errors: isValid || !key ? [] : [key],
  firstError: isValid ? undefined : message ?? key,
  error: isValid ? undefined : message ?? key,
});

