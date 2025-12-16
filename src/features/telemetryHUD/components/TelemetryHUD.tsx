/**
 * Telemetry HUD Component
 * 
 * Development overlay showing runtime health metrics:
 * - Active listeners, timers, subscribers
 * - AI telemetry (intents, LLM fallbacks, guardrails)
 * - Analytics telemetry (buffer, sessions, screen views)
 * - OCR telemetry (attempts, success rate, confidence)
 */

import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../context/ThemeContext';
import { useTelemetryMetrics } from '../hooks/useTelemetryMetrics';

interface TelemetryHUDProps {
  /** Whether HUD is visible */
  visible?: boolean;
  /** Toggle visibility */
  onToggle?: () => void;
}

export function TelemetryHUD({ visible = false, onToggle }: TelemetryHUDProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const metrics = useTelemetryMetrics(1000); // Refresh every 1s

  const styles = createStyles(colors, isDark, insets);

  if (!visible) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🔍 Telemetry HUD</Text>
        {onToggle && (
          <Pressable onPress={onToggle} style={styles.closeButton}>
            <Ionicons name="close" size={20} color={colors.text} />
          </Pressable>
        )}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Listeners Section */}
        <Section title="📡 Listeners" color="#3B82F6">
          <MetricRow label="Active" value={metrics.listeners.active} />
          <MetricRow label="Subscribers" value={metrics.listeners.subscribers} />
          <MetricRow label="Avg Interval" value={`${metrics.listeners.avgInterval}ms`} />
          <MetricRow label="Memory" value={metrics.listeners.memoryEstimate} />
        </Section>

        {/* AI Section */}
        <Section title="🤖 AI Assistant" color="#8B5CF6">
          <MetricRow
            label="LLM Fallbacks"
            value={metrics.ai.llmFallbacks}
            warning={metrics.ai.llmFallbacks > 10}
          />
          <MetricRow
            label="Intents"
            value={metrics.ai?.intentCounts && typeof metrics.ai.intentCounts === 'object' ? Object.keys(metrics.ai.intentCounts).length : 0}
          />
          <MetricRow
            label="Guardrail Triggers"
            value={metrics.ai?.guardrailTriggers && typeof metrics.ai.guardrailTriggers === 'object' ? Object.keys(metrics.ai.guardrailTriggers).length : 0}
            warning={metrics.ai?.guardrailTriggers && typeof metrics.ai.guardrailTriggers === 'object' ? Object.keys(metrics.ai.guardrailTriggers).length > 5 : false}
          />
          {metrics.ai?.intentCounts && typeof metrics.ai.intentCounts === 'object' && Object.keys(metrics.ai.intentCounts).length > 0 && (
            <View style={styles.subsection}>
              <Text style={styles.subtitle}>Top Intents:</Text>
              {Object.entries(metrics.ai.intentCounts)
                .sort(([, a], [, b]) => (b as number) - (a as number))
                .slice(0, 3)
                .map(([intent, count]) => (
                  <MetricRow key={intent} label={`  ${intent}`} value={count} />
                ))}
            </View>
          )}
          {metrics.ai?.guardrailTriggers && typeof metrics.ai.guardrailTriggers === 'object' && Object.keys(metrics.ai.guardrailTriggers).length > 0 && (
            <View style={styles.subsection}>
              <Text style={styles.subtitle}>Guardrails:</Text>
              {Object.entries(metrics.ai.guardrailTriggers)
                .sort(([, a], [, b]) => (b as number) - (a as number))
                .slice(0, 3)
                .map(([trigger, count]) => (
                  <MetricRow
                    key={trigger}
                    label={`  ${trigger}`}
                    value={count}
                    warning={(count as number) > 3}
                  />
                ))}
            </View>
          )}
        </Section>

        {/* Analytics Section */}
        <Section title="📊 Analytics" color="#10B981">
          <MetricRow label="Buffer Depth" value={metrics.analytics.bufferDepth} />
          <MetricRow label="Buffer Size" value={metrics.analytics.bufferSize} />
          <MetricRow
            label="Session"
            value={metrics.analytics.sessionActive ? 'Active' : 'Inactive'}
            warning={!metrics.analytics.sessionActive}
          />
          <MetricRow label="Screen Views" value={metrics.analytics.screenViews} />
        </Section>

        {/* OCR Section */}
        <Section title="📸 OCR" color="#F59E0B">
          <MetricRow label="Attempts" value={metrics.ocr.totalAttempts} />
          <MetricRow
            label="Success Rate"
            value={`${metrics.ocr.successRate.toFixed(1)}%`}
            warning={metrics.ocr.successRate < 70}
          />
          <MetricRow
            label="Avg Confidence"
            value={`${metrics.ocr.avgConfidence.toFixed(1)}%`}
            warning={metrics.ocr.avgConfidence < 70}
          />
          <MetricRow label="Avg Time" value={`${metrics.ocr.avgTime.toFixed(0)}ms`} />
          <MetricRow
            label="Fallback Rate"
            value={`${metrics.ocr.fallbackRate.toFixed(1)}%`}
            warning={metrics.ocr.fallbackRate > 30}
          />
        </Section>
      </ScrollView>
    </View>
  );
}

interface SectionProps {
  title: string;
  color: string;
  children: React.ReactNode;
}

function Section({ title, color, children }: SectionProps) {
  const { colors, isDark } = useTheme();
  const styles = createStyles(colors, isDark);

  return (
    <View style={styles.section}>
      <View style={[styles.sectionHeader, { borderLeftColor: color }]}>
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );
}

interface MetricRowProps {
  label: string;
  value: string | number;
  warning?: boolean;
}

function MetricRow({ label, value, warning }: MetricRowProps) {
  const { colors, isDark } = useTheme();
  const styles = createStyles(colors, isDark);

  return (
    <View style={styles.metricRow}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.metricValue, warning && styles.metricValueWarning]}>
        {value}
      </Text>
    </View>
  );
}

function createStyles(colors: any, isDark: boolean, insets?: any) {
  return StyleSheet.create({
    container: {
      position: 'absolute',
      top: insets?.top || 0,
      right: 0,
      bottom: insets?.bottom || 0,
      left: 0,
      backgroundColor: isDark ? 'rgba(0, 0, 0, 0.95)' : 'rgba(255, 255, 255, 0.95)',
      zIndex: 9999,
      padding: 12,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
      paddingBottom: 8,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
    },
    title: {
      fontSize: 18,
      fontWeight: 'bold',
      color: colors.text,
    },
    closeButton: {
      padding: 4,
    },
    content: {
      flex: 1,
    },
    section: {
      marginBottom: 16,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
      borderRadius: 8,
      padding: 12,
    },
    sectionHeader: {
      borderLeftWidth: 3,
      paddingLeft: 8,
      marginBottom: 8,
    },
    sectionTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
    },
    sectionContent: {
      gap: 4,
    },
    subsection: {
      marginTop: 8,
      paddingLeft: 8,
      borderLeftWidth: 1,
      borderLeftColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
    },
    subtitle: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.text,
      opacity: 0.7,
      marginBottom: 4,
    },
    metricRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 2,
    },
    metricLabel: {
      fontSize: 12,
      color: colors.text,
      opacity: 0.8,
    },
    metricValue: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.text,
    },
    metricValueWarning: {
      color: '#EF4444',
    },
  });
}

