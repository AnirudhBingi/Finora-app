/**
 * Reliability Metrics Card Component
 * 
 * Displays detailed trust and reliability scores with breakdown
 * from billchop, chores, and verification metrics.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { ReliabilityScore } from '../../types';
import Animated, { FadeInDown } from 'react-native-reanimated';
import TopBar from '../TopBar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ReliabilityMetricsCardProps {
  reliabilityScore: ReliabilityScore | undefined;
  compact?: boolean;
  showDetails?: boolean;
  onPress?: () => void;
}

const formatRelativeDate = (input?: Date | string | null) => {
  if (!input) {
    return 'No recent activity';
  }
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) {
    return 'No recent activity';
  }
  const diffMs = Date.now() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export default function ReliabilityMetricsCard({
  reliabilityScore,
  compact = false,
  showDetails = false,
  onPress,
}: ReliabilityMetricsCardProps) {
  const { colors, isDark } = useTheme();
  const [showBreakdownModal, setShowBreakdownModal] = useState(false);

  if (!reliabilityScore) {
    return null;
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#10B981'; // Green
    if (score >= 60) return '#F59E0B'; // Amber
    return '#EF4444'; // Red
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return 'Excellent';
    if (score >= 80) return 'Very Good';
    if (score >= 70) return 'Good';
    if (score >= 60) return 'Fair';
    return 'Needs Improvement';
  };

  const overallColor = getScoreColor(reliabilityScore.score);
  const billchopColor = getScoreColor(reliabilityScore.splitBillScore);
  const choreColor = getScoreColor(reliabilityScore.choreScore);
  const verificationColor = getScoreColor(reliabilityScore.verificationScore);
  const communityScore = reliabilityScore.communityScore ?? 0;
  const communityColor = getScoreColor(communityScore);
  const communityMetrics = reliabilityScore.communityMetrics;

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      setShowBreakdownModal(true);
    }
  };

  // Compact version for community screen
  if (compact) {
    return (
      <>
        <TouchableOpacity
          style={[styles.compactCard, { backgroundColor: colors.surface }]}
          onPress={handlePress}
          activeOpacity={0.7}
        >
          <View style={styles.compactContent}>
            <View style={[styles.compactIconContainer, { backgroundColor: overallColor + '20' }]}>
              <Ionicons name="shield-checkmark" size={20} color={overallColor} />
            </View>
            <View style={styles.compactInfo}>
              <Text style={[styles.compactLabel, { color: colors.textSecondary }]}>
                Trust Score
              </Text>
              <Text style={[styles.compactValue, { color: overallColor }]}>
                {reliabilityScore.score}/100
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
          </View>
        </TouchableOpacity>

        {showBreakdownModal && (
          <ReliabilityBreakdownModal
            visible={showBreakdownModal}
            onClose={() => setShowBreakdownModal(false)}
            reliabilityScore={reliabilityScore}
          />
        )}
      </>
    );
  }

  // Full version for MySpace screen
  return (
    <>
      <Animated.View entering={FadeInDown.delay(100)}>
        <TouchableOpacity
          style={[styles.fullCard, { backgroundColor: colors.surface }]}
          onPress={handlePress}
          activeOpacity={0.7}
        >
          <View style={styles.fullCardHeader}>
            <View style={[styles.fullIconContainer, { backgroundColor: overallColor + '20' }]}>
              <Ionicons name="shield-checkmark" size={28} color={overallColor} />
            </View>
            <View style={styles.fullHeaderInfo}>
              <Text style={[styles.fullLabel, { color: colors.textSecondary }]}>
                Trust & Reliability Score
              </Text>
              <View style={styles.fullScoreRow}>
                <Text style={[styles.fullScoreValue, { color: overallColor }]}>
                  {reliabilityScore.score}/100
                </Text>
                <Text style={[styles.fullScoreLabel, { color: colors.textTertiary }]}>
                  {getScoreLabel(reliabilityScore.score)}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={22} color={colors.textTertiary} />
          </View>

          {showDetails && (
            <View style={[styles.breakdownSection, { borderTopColor: colors.border || 'rgba(0,0,0,0.1)' }]}>
              <View style={styles.breakdownRow}>
                <View style={styles.breakdownItem}>
                  <View style={[styles.breakdownIcon, { backgroundColor: billchopColor + '15' }]}>
                    <Ionicons name="receipt-outline" size={18} color={billchopColor} />
                  </View>
                  <Text style={[styles.breakdownValue, { color: billchopColor }]}>
                    {reliabilityScore.splitBillScore}
                  </Text>
                  <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>
                    Billchop
                  </Text>
                </View>

                <View style={styles.breakdownItem}>
                  <View style={[styles.breakdownIcon, { backgroundColor: choreColor + '15' }]}>
                    <Ionicons name="checkmark-circle-outline" size={18} color={choreColor} />
                  </View>
                  <Text style={[styles.breakdownValue, { color: choreColor }]}>
                    {reliabilityScore.choreScore}
                  </Text>
                  <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>
                    Chores
                  </Text>
                </View>

                <View style={styles.breakdownItem}>
                  <View style={[styles.breakdownIcon, { backgroundColor: communityColor + '15' }]}>
                    <Ionicons name="sparkles-outline" size={18} color={communityColor} />
                  </View>
                  <Text style={[styles.breakdownValue, { color: communityColor }]}>
                    {communityScore}
                  </Text>
                  <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>
                    Community
                  </Text>
                </View>

                <View style={styles.breakdownItem}>
                  <View style={[styles.breakdownIcon, { backgroundColor: verificationColor + '15' }]}>
                    <Ionicons name="checkmark-done-circle-outline" size={18} color={verificationColor} />
                  </View>
                  <Text style={[styles.breakdownValue, { color: verificationColor }]}>
                    {reliabilityScore.verificationScore}
                  </Text>
                  <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>
                    Verified
                  </Text>
                </View>
              </View>
            </View>
          )}
        </TouchableOpacity>
      </Animated.View>

      {showBreakdownModal && (
        <ReliabilityBreakdownModal
          visible={showBreakdownModal}
          onClose={() => setShowBreakdownModal(false)}
          reliabilityScore={reliabilityScore}
        />
      )}
    </>
  );
}

// Detailed Breakdown Modal
function ReliabilityBreakdownModal({
  visible,
  onClose,
  reliabilityScore,
}: {
  visible: boolean;
  onClose: () => void;
  reliabilityScore: ReliabilityScore;
}) {
  const { colors } = useTheme();
  const communityScore = reliabilityScore.communityScore ?? 0;
  const communityMetrics = reliabilityScore.communityMetrics;

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#10B981';
    if (score >= 60) return '#F59E0B';
    return '#EF4444';
  };

  const renderMetricRow = (label: string, value: number | string, color?: string) => (
    <View style={[styles.metricRow, { borderBottomColor: colors.border || 'rgba(0,0,0,0.05)' }]}>
      <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.metricValue, { color: color || colors.textPrimary }]}>
        {typeof value === 'number' ? `${value}%` : value}
      </Text>
    </View>
  );

  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
        <TopBar
          title="Trust & Reliability"
          subtitle="Detailed breakdown"
          showBack
          onBackPress={onClose}
        />

        <ScrollView 
          style={styles.modalContent} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: Math.max(40, insets.bottom + 20) }}
        >
          {/* Overall Score */}
          <View style={[styles.section, { backgroundColor: colors.surface }]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="shield-checkmark" size={24} color={getScoreColor(reliabilityScore.score)} />
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Overall Score
              </Text>
            </View>
            <Text style={[styles.overallScore, { color: getScoreColor(reliabilityScore.score) }]}>
              {reliabilityScore.score}/100
            </Text>
          </View>

          {/* Billchop Metrics */}
          <View style={[styles.section, { backgroundColor: colors.surface }]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="receipt-outline" size={24} color={getScoreColor(reliabilityScore.splitBillScore)} />
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Billchop Reliability
              </Text>
            </View>
            <Text style={[styles.componentScore, { color: getScoreColor(reliabilityScore.splitBillScore) }]}>
              {reliabilityScore.splitBillScore}/100
            </Text>
            {reliabilityScore.splitBillMetrics && (
              <>
                {renderMetricRow('Settlement Timeliness', reliabilityScore.splitBillMetrics.settlementTimeliness)}
                {renderMetricRow('Payment Consistency', reliabilityScore.splitBillMetrics.paymentConsistency)}
                {renderMetricRow('On-Time Settlements', `${reliabilityScore.splitBillMetrics.onTimeSettlements}/${reliabilityScore.splitBillMetrics.totalSplitExpenses}`)}
                {renderMetricRow('Avg Settlement Days', Math.round(reliabilityScore.splitBillMetrics.averageSettlementDays))}
                {renderMetricRow('Group Participation', reliabilityScore.splitBillMetrics.groupParticipationLevel)}
              </>
            )}
          </View>

          {/* Chore Metrics */}
          <View style={[styles.section, { backgroundColor: colors.surface }]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="checkmark-circle-outline" size={24} color={getScoreColor(reliabilityScore.choreScore)} />
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Chore Reliability
              </Text>
            </View>
            <Text style={[styles.componentScore, { color: getScoreColor(reliabilityScore.choreScore) }]}>
              {reliabilityScore.choreScore}/100
            </Text>
            {reliabilityScore.choreMetrics && (
              <>
                {renderMetricRow('Completion Rate', reliabilityScore.choreMetrics.completionRate)}
                {renderMetricRow('Punctuality Score', reliabilityScore.choreMetrics.punctualityScore)}
                {renderMetricRow('Quality Score', reliabilityScore.choreMetrics.qualityScore)}
                {renderMetricRow('Completed Chores', `${reliabilityScore.choreMetrics.completedGroupChores}/${reliabilityScore.choreMetrics.totalGroupChores}`)}
                {renderMetricRow('Grab Task Participation', reliabilityScore.choreMetrics.grabTaskParticipation)}
              </>
            )}
          </View>

          {/* Community Contributions */}
          <View style={[styles.section, { backgroundColor: colors.surface }]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="sparkles-outline" size={24} color={getScoreColor(communityScore)} />
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Community Contributions
              </Text>
            </View>
            <Text style={[styles.componentScore, { color: getScoreColor(communityScore) }]}>
              {communityScore}/100
            </Text>
            {communityMetrics && (
              <>
                {renderMetricRow('Total Contributions', communityMetrics.totalContributions)}
                {renderMetricRow('Last 30 Days', communityMetrics.recentContributions)}
                {renderMetricRow('Avg Engagement', communityMetrics.averageEngagement.toFixed(1))}
                {renderMetricRow('Content Diversity', communityMetrics.diversityCount)}
                {renderMetricRow('Last Contribution', formatRelativeDate(communityMetrics.lastContributionAt))}
              </>
            )}
          </View>

          {/* Verification */}
          <View style={[styles.section, { backgroundColor: colors.surface }]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="checkmark-done-circle-outline" size={24} color={getScoreColor(reliabilityScore.verificationScore)} />
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Account Verification
              </Text>
            </View>
            <Text style={[styles.componentScore, { color: getScoreColor(reliabilityScore.verificationScore) }]}>
              {reliabilityScore.verificationScore}/100
            </Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // Compact card styles (for community screen)
  compactCard: {
    borderRadius: 12,
    padding: 12,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  compactContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  compactIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  compactInfo: {
    flex: 1,
  },
  compactLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  compactValue: {
    fontSize: 20,
    fontWeight: '700',
  },

  // Full card styles (for MySpace screen)
  fullCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  fullCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fullIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  fullHeaderInfo: {
    flex: 1,
  },
  fullLabel: {
    fontSize: 13,
    marginBottom: 4,
  },
  fullScoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  fullScoreValue: {
    fontSize: 28,
    fontWeight: '700',
  },
  fullScoreLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  breakdownSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    // borderTopColor will be set dynamically based on theme
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    rowGap: 16,
  },
  breakdownItem: {
    alignItems: 'center',
    width: '48%',
  },
  breakdownIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  breakdownValue: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 8,
  },
  breakdownLabel: {
    fontSize: 12,
  },

  // Modal styles
  modalContainer: {
    flex: 1,
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  section: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  overallScore: {
    fontSize: 36,
    fontWeight: '700',
    textAlign: 'center',
    marginVertical: 8,
  },
  componentScore: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 16,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    // borderBottomColor will be set dynamically
  },
  metricLabel: {
    fontSize: 14,
    flex: 1,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '600',
  },
});

