import { Alert } from 'react-native';
import { doc, setDoc, serverTimestamp, collection, addDoc } from 'firebase/firestore';
import { db } from './firebase';

export interface ReportData {
  reporterId: string;
  reporterName: string;
  contentId: string;
  contentType: 'post' | 'marketplace' | 'room' | 'roommate' | 'event';
  contentTitle: string;
  reason: ReportReason;
  description?: string;
  evidence?: string[]; // URLs to screenshots or other evidence
}

export type ReportReason = 
  | 'spam'
  | 'inappropriate_content'
  | 'harassment'
  | 'fake_information'
  | 'scam'
  | 'violence'
  | 'hate_speech'
  | 'copyright_violation'
  | 'privacy_violation'
  | 'other';

export interface ReportResponse {
  success: boolean;
  reportId?: string;
  message: string;
  actionTaken?: 'content_removed' | 'user_warned' | 'user_suspended' | 'no_action';
}

class ReportService {
  private static instance: ReportService;

  public static getInstance(): ReportService {
    if (!ReportService.instance) {
      ReportService.instance = new ReportService();
    }
    return ReportService.instance;
  }

  /**
   * Report content with detailed information
   */
  async reportContent(reportData: ReportData): Promise<ReportResponse> {
    try {
      // Validate report data
      if (!this.validateReportData(reportData)) {
        return {
          success: false,
          message: 'Invalid report data. Please check all fields.'
        };
      }

      // Create report document
      const reportId = `report_${Date.now()}_${reportData.reporterId}`;
      const reportRef = doc(db, 'reports', reportId);
      
      await setDoc(reportRef, {
        ...reportData,
        id: reportId,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        priority: this.calculatePriority(reportData.reason),
        reviewedBy: null,
        reviewedAt: null,
        resolution: null
      });

      // Log the report for monitoring
      console.log('Report submitted:', {
        reportId,
        contentType: reportData.contentType,
        reason: reportData.reason,
        reporterId: reportData.reporterId
      });

      // Send notification to moderators (if implemented)
      await this.notifyModerators(reportData);

      return {
        success: true,
        reportId,
        message: 'Report submitted successfully. Our team will review it shortly.',
        actionTaken: 'no_action'
      };

    } catch (error) {
      console.error('Error submitting report:', error);
      return {
        success: false,
        message: 'Failed to submit report. Please try again later.'
      };
    }
  }

  /**
   * Get available report reasons with descriptions
   */
  getReportReasons(): Array<{
    key: ReportReason;
    title: string;
    description: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
  }> {
    return [
      {
        key: 'spam',
        title: 'Spam',
        description: 'Repetitive, unwanted, or irrelevant content',
        severity: 'medium'
      },
      {
        key: 'inappropriate_content',
        title: 'Inappropriate Content',
        description: 'Content that violates community guidelines',
        severity: 'high'
      },
      {
        key: 'harassment',
        title: 'Harassment',
        description: 'Bullying, threats, or targeted abuse',
        severity: 'critical'
      },
      {
        key: 'fake_information',
        title: 'Fake Information',
        description: 'Misleading or false information',
        severity: 'high'
      },
      {
        key: 'scam',
        title: 'Scam',
        description: 'Fraudulent or deceptive content',
        severity: 'critical'
      },
      {
        key: 'violence',
        title: 'Violence',
        description: 'Content promoting or depicting violence',
        severity: 'critical'
      },
      {
        key: 'hate_speech',
        title: 'Hate Speech',
        description: 'Content that attacks or discriminates against groups',
        severity: 'critical'
      },
      {
        key: 'copyright_violation',
        title: 'Copyright Violation',
        description: 'Unauthorized use of copyrighted material',
        severity: 'high'
      },
      {
        key: 'privacy_violation',
        title: 'Privacy Violation',
        description: 'Sharing personal information without consent',
        severity: 'high'
      },
      {
        key: 'other',
        title: 'Other',
        description: 'Other reason not listed above',
        severity: 'medium'
      }
    ];
  }

  /**
   * Show report dialog with reason selection
   */
  async showReportDialog(
    contentId: string,
    contentType: ReportData['contentType'],
    contentTitle: string,
    reporterId: string,
    reporterName: string
  ): Promise<boolean> {
    return new Promise((resolve) => {
      const reasons = this.getReportReasons();
      
      Alert.alert(
        'Report Content',
        `Why are you reporting "${contentTitle}"?`,
        reasons.map(reason => ({
          text: reason.title,
          onPress: () => this.handleReportReasonSelection(
            contentId,
            contentType,
            contentTitle,
            reporterId,
            reporterName,
            reason.key,
            resolve
          )
        })).concat([
          { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }
        ])
      );
    });
  }

  /**
   * Handle report reason selection and collect additional details
   */
  private async handleReportReasonSelection(
    contentId: string,
    contentType: ReportData['contentType'],
    contentTitle: string,
    reporterId: string,
    reporterName: string,
    reason: ReportReason,
    resolve: (success: boolean) => void
  ): Promise<void> {
    // For critical reports, ask for additional details
    const reasonData = this.getReportReasons().find(r => r.key === reason);
    
    if (reasonData?.severity === 'critical') {
      Alert.alert(
        'Additional Information',
        'Please provide any additional details that might help our review:',
        [
          { text: 'Skip', onPress: () => this.submitReport(contentId, contentType, contentTitle, reporterId, reporterName, reason, '', resolve) },
          { text: 'Add Details', onPress: () => this.collectAdditionalDetails(contentId, contentType, contentTitle, reporterId, reporterName, reason, resolve) }
        ]
      );
    } else {
      this.submitReport(contentId, contentType, contentTitle, reporterId, reporterName, reason, '', resolve);
    }
  }

  /**
   * Collect additional details for the report
   */
  private async collectAdditionalDetails(
    contentId: string,
    contentType: ReportData['contentType'],
    contentTitle: string,
    reporterId: string,
    reporterName: string,
    reason: ReportReason,
    resolve: (success: boolean) => void
  ): Promise<void> {
    // TODO: Implement a proper text input modal for additional details
    // For now, we'll use a simple prompt
    Alert.prompt(
      'Additional Details',
      'Please provide any additional information:',
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Submit', onPress: (description) => this.submitReport(contentId, contentType, contentTitle, reporterId, reporterName, reason, description || '', resolve) }
      ],
      'plain-text'
    );
  }

  /**
   * Submit the final report
   */
  private async submitReport(
    contentId: string,
    contentType: ReportData['contentType'],
    contentTitle: string,
    reporterId: string,
    reporterName: string,
    reason: ReportReason,
    description: string,
    resolve: (success: boolean) => void
  ): Promise<void> {
    const reportData: ReportData = {
      reporterId,
      reporterName,
      contentId,
      contentType,
      contentTitle,
      reason,
      description: description.trim() || undefined
    };

    const result = await this.reportContent(reportData);
    
    if (result.success) {
      Alert.alert('Report Submitted', result.message);
      resolve(true);
    } else {
      Alert.alert('Error', result.message);
      resolve(false);
    }
  }

  /**
   * Validate report data
   */
  private validateReportData(data: ReportData): boolean {
    return !!(
      data.reporterId &&
      data.reporterName &&
      data.contentId &&
      data.contentType &&
      data.contentTitle &&
      data.reason
    );
  }

  /**
   * Calculate report priority based on reason
   */
  private calculatePriority(reason: ReportReason): 'low' | 'medium' | 'high' | 'urgent' {
    const priorityMap: Record<ReportReason, 'low' | 'medium' | 'high' | 'urgent'> = {
      spam: 'low',
      inappropriate_content: 'medium',
      harassment: 'urgent',
      fake_information: 'high',
      scam: 'urgent',
      violence: 'urgent',
      hate_speech: 'urgent',
      copyright_violation: 'high',
      privacy_violation: 'high',
      other: 'medium'
    };

    return priorityMap[reason];
  }

  /**
   * Notify moderators about new report
   */
  private async notifyModerators(reportData: ReportData): Promise<void> {
    try {
      // TODO: Implement actual notification system for moderators
      // This could be Firebase Cloud Messaging, email, or in-app notifications
      console.log('Notifying moderators about report:', reportData.contentId);
    } catch (error) {
      console.error('Error notifying moderators:', error);
    }
  }

  /**
   * Get user's report history
   */
  async getUserReportHistory(userId: string): Promise<ReportData[]> {
    try {
      // TODO: Implement actual report history fetching
      return [];
    } catch (error) {
      console.error('Error fetching report history:', error);
      return [];
    }
  }

  /**
   * Check if user has already reported content
   */
  async hasUserReported(userId: string, contentId: string): Promise<boolean> {
    try {
      // TODO: Implement actual check for existing reports
      return false;
    } catch (error) {
      console.error('Error checking existing report:', error);
      return false;
    }
  }
}

export default ReportService;
