/**
 * Hook to aggregate telemetry metrics from all sources
 */

import { useState, useEffect } from 'react';
import { ListenerManager } from '../../../state/managers/ListenerManager';
import { advancedFeaturesService } from '../../../services/facade/advancedFeaturesService';

const analyticsTelemetry = advancedFeaturesService.analytics.telemetry;
const aiTelemetry = advancedFeaturesService.ai.telemetry;
const ocrMonitoring = advancedFeaturesService.receipt.monitoring;

export interface TelemetryHUDMetrics {
  listeners: {
    active: number;
    subscribers: number;
    avgInterval: number;
    memoryEstimate: string;
  };
  ai: {
    intentCounts: Record<string, number>;
    llmFallbacks: number;
    guardrailTriggers: Record<string, number>;
  };
  analytics: {
    bufferDepth: number;
    bufferSize: string;
    sessionActive: boolean;
    screenViews: number;
  };
  ocr: {
    totalAttempts: number;
    successRate: number;
    avgConfidence: number;
    avgTime: number;
    fallbackRate: number;
  };
}

function getListenerMetrics() {
  try {
    const manager = ListenerManager.getInstance();
    const metrics = manager.getMetrics();
    return {
      active: metrics.activeListeners,
      subscribers: metrics.totalSubscribers,
      avgInterval: metrics.averageUpdateInterval,
      memoryEstimate: metrics.memoryEstimate,
    };
  } catch {
    return {
      active: 0,
      subscribers: 0,
      avgInterval: 0,
      memoryEstimate: '~0KB',
    };
  }
}

function getOCRMetrics() {
  try {
    const metrics = ocrMonitoring?.getMetrics?.();
    if (!metrics) {
      return {
        totalAttempts: 0,
        successRate: 0,
        avgConfidence: 0,
        avgTime: 0,
        fallbackRate: 0,
      };
    }
    return {
      totalAttempts: metrics.totalAttempts,
      successRate: metrics.successRate,
      avgConfidence: metrics.avgConfidence,
      avgTime: metrics.avgTime,
      fallbackRate: metrics.fallbackRate,
    };
  } catch {
    return {
      totalAttempts: 0,
      successRate: 0,
      avgConfidence: 0,
      avgTime: 0,
      fallbackRate: 0,
    };
  }
}

async function getScreenViewsCount(): Promise<number> {
  try {
    const sessions = await analyticsTelemetry.sessions.getAll();
    const currentSessionId = analyticsTelemetry.getSnapshot().session.currentSessionId;
    if (currentSessionId && sessions[currentSessionId]) {
      return sessions[currentSessionId].screenViews?.length || 0;
    }
    return 0;
  } catch {
    return 0;
  }
}

export function useTelemetryMetrics(refreshInterval: number = 1000): TelemetryHUDMetrics {
  const [metrics, setMetrics] = useState<TelemetryHUDMetrics>(() => {
    const analyticsSnapshot = analyticsTelemetry.getSnapshot();
    return {
      listeners: getListenerMetrics(),
      ai: aiTelemetry.getSnapshot(),
      analytics: {
        bufferDepth: analyticsSnapshot?.eventBuffer?.queueSize ?? 0,
        bufferSize: `${analyticsSnapshot?.eventBuffer?.queueSize ?? 0} events`,
        sessionActive: !!analyticsSnapshot?.session?.currentSessionId,
        screenViews: 0, // Will be loaded async
      },
      ocr: getOCRMetrics(),
    };
  });

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    // Update immediately
    const update = async () => {
      const analyticsSnapshot = analyticsTelemetry.getSnapshot();
      const screenViews = await getScreenViewsCount();
      setMetrics({
        listeners: getListenerMetrics(),
        ai: aiTelemetry.getSnapshot(),
        analytics: {
          bufferDepth: analyticsSnapshot?.eventBuffer?.queueSize ?? 0,
          bufferSize: `${analyticsSnapshot?.eventBuffer?.queueSize ?? 0} events`,
          sessionActive: !!analyticsSnapshot?.session?.currentSessionId,
          screenViews,
        },
        ocr: getOCRMetrics(),
      });
    };

    // Subscribe to AI telemetry
    const unsubscribeAI = aiTelemetry.subscribe(() => {
      setMetrics((prev) => ({
        ...prev,
        ai: aiTelemetry.getSnapshot(),
      }));
    });

    // Subscribe to analytics telemetry
    const unsubscribeAnalytics = analyticsTelemetry.subscribe(async (snapshot) => {
      if (!snapshot?.eventBuffer) {
        return; // Skip update if snapshot is invalid
      }
      const screenViews = await getScreenViewsCount();
      setMetrics((prev) => ({
        ...prev,
        analytics: {
          bufferDepth: snapshot.eventBuffer?.queueSize ?? 0,
          bufferSize: `${snapshot.eventBuffer?.queueSize ?? 0} events`,
          sessionActive: !!snapshot.session?.currentSessionId,
          screenViews,
        },
      }));
    });

    // Subscribe to OCR telemetry
    const unsubscribeOCR = ocrMonitoring?.subscribe?.(() => {
      setMetrics((prev) => ({
        ...prev,
        ocr: getOCRMetrics(),
      }));
    });

    // Periodic refresh for listener metrics (they don't have subscriptions)
    interval = setInterval(() => {
      setMetrics((prev) => ({
        ...prev,
        listeners: getListenerMetrics(),
      }));
    }, refreshInterval);

    // Initial update
    update();

    return () => {
      unsubscribeAI();
        unsubscribeAnalytics();
        unsubscribeOCR?.();
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [refreshInterval]);

  return metrics;
}

