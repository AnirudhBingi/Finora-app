/**
 * Moderation Queue Screen
 * 
 * Allows admins to review and take action on reported content and users.
 * Shows pending reports with options to dismiss, hide content, or ban users.
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Pressable,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TopBar from '../components/TopBar';
import { BoldCard, BoldActionButton } from '../components/UIComponents';
import { getFirestore } from '../lib/firebase';
import { collection, query, where, getDocs, orderBy, updateDoc, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { getCurrentUserId } from '../utils/authUtils';
import { RootStackParamList } from '../types/navigation';
import { communityService } from '../services/facade/communityService';
import { formatSafe } from '../utils/dateSafe';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface ContentReport {
  id: string;
  contentId: string;
  contentType: string;
  reporterId: string;
  reporterName: string;
  reportedUserId: string;
  contentTitle: string;
  reason: string;
  description: string;
  status: 'pending' | 'reviewed' | 'dismissed' | 'action_taken';
  reviewedBy: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface UserReport {
  id: string;
  reportedUserId: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  description: string;
  status: 'pending' | 'reviewed' | 'dismissed' | 'action_taken';
  reviewedBy: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const db = getFirestore();

export default function ModerationQueueScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const userId = getCurrentUserId();
  
  const [contentReports, setContentReports] = useState<ContentReport[]>([]);
  const [userReports, setUserReports] = useState<UserReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'content' | 'users'>('content');

  // Load reports
  const loadReports = async () => {
    if (!userId) return;

    try {
      setLoading(true);
      
      // Load content reports
      const contentReportsCollection = collection(db, 'content_reports');
      const contentReportsQuery = query(
        contentReportsCollection,
        where('status', '==', 'pending'),
        orderBy('createdAt', 'desc')
      );
      const contentReportsSnapshot = await getDocs(contentReportsQuery);
      const contentReportsData: ContentReport[] = contentReportsSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          contentId: data.contentId,
          contentType: data.contentType,
          reporterId: data.reporterId,
          reporterName: data.reporterName,
          reportedUserId: data.reportedUserId,
          contentTitle: data.contentTitle,
          reason: data.reason,
          description: data.description || '',
          status: data.status,
          reviewedBy: data.reviewedBy || null,
          reviewedAt: data.reviewedAt?.toDate() || null,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
        };
      });
      setContentReports(contentReportsData);

      // Load user reports
      const userReportsCollection = collection(db, 'user_reports');
      const userReportsQuery = query(
        userReportsCollection,
        where('status', '==', 'pending'),
        orderBy('createdAt', 'desc')
      );
      const userReportsSnapshot = await getDocs(userReportsQuery);
      const userReportsData: UserReport[] = userReportsSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          reportedUserId: data.reportedUserId,
          reporterId: data.reporterId,
          reporterName: data.reporterName,
          reason: data.reason,
          description: data.description || '',
          status: data.status,
          reviewedBy: data.reviewedBy || null,
          reviewedAt: data.reviewedAt?.toDate() || null,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
        };
      });
      setUserReports(userReportsData);
    } catch (error) {
      console.error('Failed to load reports:', error);
      Alert.alert('Error', 'Failed to load moderation queue');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [userId]);

  const handleDismissReport = async (reportId: string, reportType: 'content' | 'user') => {
    if (!userId) return;

    try {
      const collectionName = reportType === 'content' ? 'content_reports' : 'user_reports';
      const reportRef = doc(db, collectionName, reportId);
      
      await updateDoc(reportRef, {
        status: 'dismissed',
        reviewedBy: userId,
        reviewedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Reload reports
      await loadReports();
      Alert.alert('Success', 'Report dismissed');
    } catch (error) {
      console.error('Failed to dismiss report:', error);
      Alert.alert('Error', 'Failed to dismiss report');
    }
  };

  const handleHideContent = async (report: ContentReport) => {
    if (!userId) return;

    Alert.alert(
      'Hide Content',
      'Are you sure you want to hide this content? It will no longer be visible to other users.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Hide',
          style: 'destructive',
          onPress: async () => {
            try {
              // Update report status
              const reportRef = doc(db, 'content_reports', report.id);
              await updateDoc(reportRef, {
                status: 'action_taken',
                reviewedBy: userId,
                reviewedAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });

              // Hide the content based on type
              switch (report.contentType) {
                case 'post':
                  await communityService.posts.updatePost(report.contentId, { 
                    status: 'hidden',
                    isActive: false,
                  });
                  break;
                case 'marketplace':
                  await communityService.marketplace.updateMarketplaceItem?.(report.contentId, { 
                    status: 'removed',
                  });
                  break;
                case 'event':
                  await communityService.events.updateEvent(report.contentId, { 
                    status: 'cancelled',
                  });
                  break;
              }

              // Reload reports
              await loadReports();
              Alert.alert('Success', 'Content has been hidden');
            } catch (error) {
              console.error('Failed to hide content:', error);
              Alert.alert('Error', 'Failed to hide content');
            }
          },
        },
      ]
    );
  };

  const handleViewContent = (report: ContentReport) => {
    navigation.navigate('UnifiedCommunityDetail', {
      contentId: report.contentId,
      contentType: report.contentType as 'post' | 'marketplace' | 'room' | 'roommate' | 'event',
    });
  };

  const handleViewReportedUser = (reportedUserId: string) => {
    navigation.navigate('MySpace', { userId: reportedUserId });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar
        variant="screen"
        title="Moderation Queue"
        subtitle={`${contentReports.length + userReports.length} pending reports`}
        onBackPress={() => navigation.goBack()}
      />

      {/* Tab Selector */}
      <View style={{ 
        flexDirection: 'row', 
        paddingHorizontal: 16, 
        paddingTop: 16, 
        borderBottomWidth: 1, 
        borderBottomColor: colors.border,
      }}>
        <Pressable
          onPress={() => setActiveTab('content')}
          style={{
            flex: 1,
            paddingVertical: 12,
            alignItems: 'center',
            borderBottomWidth: 2,
            borderBottomColor: activeTab === 'content' ? colors.primary : 'transparent',
          }}
        >
          <Text style={{ 
            fontSize: 16, 
            fontWeight: '600', 
            color: activeTab === 'content' ? colors.primary : colors.textSecondary 
          }}>
            Content ({contentReports.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab('users')}
          style={{
            flex: 1,
            paddingVertical: 12,
            alignItems: 'center',
            borderBottomWidth: 2,
            borderBottomColor: activeTab === 'users' ? colors.primary : 'transparent',
          }}
        >
          <Text style={{ 
            fontSize: 16, 
            fontWeight: '600', 
            color: activeTab === 'users' ? colors.primary : colors.textSecondary 
          }}>
            Users ({userReports.length})
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{ marginTop: 16, color: colors.textSecondary }}>Loading reports...</Text>
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ 
            padding: 16,
            paddingBottom: Math.max(insets.bottom + 16, 16),
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadReports();
              }}
              colors={[colors.primary]}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          {activeTab === 'content' ? (
            <>
              {contentReports.length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: 60 }}>
                  <Ionicons name="checkmark-circle" size={64} color={colors.success} />
                  <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginTop: 16 }}>
                    No Pending Reports
                  </Text>
                  <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 8, textAlign: 'center' }}>
                    All content reports have been reviewed
                  </Text>
                </View>
              ) : (
                contentReports.map((report) => (
                  <BoldCard key={report.id} color={colors.surface} style={{ marginBottom: 16 }}>
                    <View style={{ marginBottom: 12 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                            {report.contentTitle}
                          </Text>
                          <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>
                            {report.contentType} • Reported by {report.reporterName}
                          </Text>
                        </View>
                        <View style={{
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 8,
                          backgroundColor: colors.error + '20',
                        }}>
                          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.error }}>
                            {report.reason}
                          </Text>
                        </View>
                      </View>
                      
                      {report.description && (
                        <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 8 }}>
                          {report.description}
                        </Text>
                      )}
                      
                      <Text style={{ fontSize: 12, color: colors.textTertiary, marginTop: 8 }}>
                        Reported {formatSafe(report.createdAt, 'MMM dd, yyyy h:mm a')}
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                      <BoldActionButton
                        title="View"
                        icon="eye"
                        variant="secondary"
                        size="small"
                        onPress={() => handleViewContent(report)}
                        style={{ flex: 1 }}
                      />
                      <BoldActionButton
                        title="Dismiss"
                        icon="close-circle"
                        variant="secondary"
                        size="small"
                        onPress={() => handleDismissReport(report.id, 'content')}
                        style={{ flex: 1 }}
                      />
                      <BoldActionButton
                        title="Hide"
                        icon="eye-off"
                        variant="primary"
                        size="small"
                        onPress={() => handleHideContent(report)}
                        style={{ flex: 1 }}
                      />
                    </View>
                  </BoldCard>
                ))
              )}
            </>
          ) : (
            <>
              {userReports.length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: 60 }}>
                  <Ionicons name="checkmark-circle" size={64} color={colors.success} />
                  <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginTop: 16 }}>
                    No Pending Reports
                  </Text>
                  <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 8, textAlign: 'center' }}>
                    All user reports have been reviewed
                  </Text>
                </View>
              ) : (
                userReports.map((report) => (
                  <BoldCard key={report.id} color={colors.surface} style={{ marginBottom: 16 }}>
                    <View style={{ marginBottom: 12 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                            User Report
                          </Text>
                          <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>
                            Reported by {report.reporterName}
                          </Text>
                        </View>
                        <View style={{
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 8,
                          backgroundColor: colors.error + '20',
                        }}>
                          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.error }}>
                            {report.reason}
                          </Text>
                        </View>
                      </View>
                      
                      {report.description && (
                        <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 8 }}>
                          {report.description}
                        </Text>
                      )}
                      
                      <Text style={{ fontSize: 12, color: colors.textTertiary, marginTop: 8 }}>
                        Reported {formatSafe(report.createdAt, 'MMM dd, yyyy h:mm a')}
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                      <BoldActionButton
                        title="View User"
                        icon="person"
                        variant="secondary"
                        size="small"
                        onPress={() => handleViewReportedUser(report.reportedUserId)}
                        style={{ flex: 1 }}
                      />
                      <BoldActionButton
                        title="Dismiss"
                        icon="close-circle"
                        variant="secondary"
                        size="small"
                        onPress={() => handleDismissReport(report.id, 'user')}
                        style={{ flex: 1 }}
                      />
                      <BoldActionButton
                        title="Ban User"
                        icon="ban"
                        variant="primary"
                        size="small"
                        onPress={() => Alert.alert('Not Implemented', 'Ban user functionality coming soon')}
                        style={{ flex: 1 }}
                      />
                    </View>
                  </BoldCard>
                ))
              )}
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

