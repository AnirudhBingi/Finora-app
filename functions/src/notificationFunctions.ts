import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

const REGION = 'us-central1';

if (!admin.apps.length) {
  admin.initializeApp();
}

interface PaymentReminder {
  id: string;
  userId: string;
  creditorId: string;
  amount: number;
  currency: string;
  reminderDate: admin.firestore.Timestamp;
  urgency: 'gentle' | 'normal' | 'urgent';
  status: 'pending' | 'sent' | 'completed' | 'cancelled';
  remindersSent: number;
  lastSent?: admin.firestore.Timestamp;
}

interface SettlementReminder {
  id: string;
  fromUserId: string;
  toUserId: string;
  amount: number;
  currency: string;
  dueDate: admin.firestore.Timestamp;
  nextReminderAt: admin.firestore.Timestamp;
  reminderType: 'gentle' | 'normal' | 'urgent';
  remindersSent: number;
  isActive: boolean;
}

/**
 * Scheduled function to send payment reminders
 * Runs every hour to check for reminders due to be sent
 */
export const sendScheduledPaymentReminders = functions
  .region(REGION)
  .pubsub.schedule('every 1 hours')
  .timeZone('UTC')
  .onRun(async (context) => {
    try {
      console.log('🔄 [ScheduledReminders] Checking for payment reminders due...');
      
      const db = admin.firestore();
      const now = admin.firestore.Timestamp.now();
      const oneHourAgo = admin.firestore.Timestamp.fromMillis(now.toMillis() - 60 * 60 * 1000);
      
      // Query payment reminders due in the last hour
      const paymentRemindersQuery = db
        .collection('paymentReminders')
        .where('status', '==', 'pending')
        .where('reminderDate', '<=', now)
        .where('reminderDate', '>=', oneHourAgo)
        .limit(100);
      
      const paymentRemindersSnapshot = await paymentRemindersQuery.get();
      
      console.log(`📋 [ScheduledReminders] Found ${paymentRemindersSnapshot.size} payment reminders due`);
      
      // Process payment reminders in parallel batches
      const paymentReminderDocs = paymentRemindersSnapshot.docs.filter(doc => {
        const reminder = doc.data() as PaymentReminder;
        if (reminder.lastSent) {
          const lastSentTime = reminder.lastSent.toMillis();
          const hoursSinceLastSent = (now.toMillis() - lastSentTime) / (1000 * 60 * 60);
          return hoursSinceLastSent >= 24; // Only process if not sent within last 24 hours
        }
        return true;
      });
      
      const paymentResults = await Promise.allSettled(
        paymentReminderDocs.map(async (doc) => {
          const reminder = { id: doc.id, ...doc.data() } as PaymentReminder;
          
          // Send push notification via Cloud Function
          await sendPaymentReminderNotification(reminder);
          
          // Update reminder status
          await doc.ref.update({
            status: 'sent',
            lastSent: admin.firestore.FieldValue.serverTimestamp(),
            remindersSent: admin.firestore.FieldValue.increment(1),
          });
          
          console.log(`✅ [ScheduledReminders] Sent reminder ${reminder.id} to user ${reminder.userId}`);
          return reminder.id;
        })
      );
      
      let sentCount = paymentResults.filter(r => r.status === 'fulfilled').length;
      let errorCount = paymentResults.filter(r => r.status === 'rejected').length;
      
      paymentResults.forEach((result, index) => {
        if (result.status === 'rejected') {
          console.error(`❌ [ScheduledReminders] Failed to send reminder ${paymentReminderDocs[index].id}:`, result.reason);
        }
      });
      
      // Query settlement reminders due
      const settlementRemindersQuery = db
        .collection('settlement_reminders')
        .where('isActive', '==', true)
        .where('nextReminderAt', '<=', now)
        .limit(100);
      
      const settlementRemindersSnapshot = await settlementRemindersQuery.get();
      
      console.log(`📋 [ScheduledReminders] Found ${settlementRemindersSnapshot.size} settlement reminders due`);
      
      // Process settlement reminders in parallel
      const settlementResults = await Promise.allSettled(
        settlementRemindersSnapshot.docs.map(async (doc) => {
          const reminder = { id: doc.id, ...doc.data() } as SettlementReminder;
          
          // Send notification to user who owes (fromUserId)
          await sendSettlementReminderNotification(reminder);
          
          // Calculate next reminder time (escalate urgency)
          const nextReminderAt = calculateNextReminderTime(reminder);
          
          // Update reminder
          await doc.ref.update({
            remindersSent: admin.firestore.FieldValue.increment(1),
            nextReminderAt,
            reminderType: escalateUrgency(reminder.reminderType, reminder.remindersSent),
          });
          
          console.log(`✅ [ScheduledReminders] Sent settlement reminder ${reminder.id}`);
          return reminder.id;
        })
      );
      
      sentCount += settlementResults.filter(r => r.status === 'fulfilled').length;
      errorCount += settlementResults.filter(r => r.status === 'rejected').length;
      
      settlementResults.forEach((result, index) => {
        if (result.status === 'rejected') {
          console.error(`❌ [ScheduledReminders] Failed to send settlement reminder ${settlementRemindersSnapshot.docs[index].id}:`, result.reason);
        }
      });
      
      console.log(`✅ [ScheduledReminders] Completed: ${sentCount} sent, ${errorCount} errors`);
      
      return { sent: sentCount, errors: errorCount };
    } catch (error) {
      console.error('❌ [ScheduledReminders] Fatal error:', error);
      throw error;
    }
  });

/**
 * Send payment reminder notification via push/email
 */
async function sendPaymentReminderNotification(reminder: PaymentReminder): Promise<void> {
  try {
    // Get user's notification preferences
    const userDoc = await admin.firestore().collection('users').doc(reminder.userId).get();
    const userData = userDoc.data();
    
    if (!userData) {
      throw new Error('User not found');
    }
    
    // Get creditor name
    const creditorDoc = await admin.firestore().collection('users').doc(reminder.creditorId).get();
    const creditorName = creditorDoc.data()?.name || 'a friend';
    
    const title = getReminderTitle(reminder.urgency);
    const body = generateReminderMessage(reminder.amount, reminder.currency, creditorName, reminder.urgency);
    
    // Create notification document
    await admin.firestore().collection('notifications').add({
      userId: reminder.userId,
      title,
      body,
      type: 'payment_reminder',
      data: {
        reminderId: reminder.id,
        type: 'payment_reminder',
        userId: reminder.userId,
        creditorId: reminder.creditorId,
        amount: reminder.amount,
        currency: reminder.currency,
        urgency: reminder.urgency,
      },
      isRead: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    
    // Call push notification function (if exists)
    try {
      const httpsAny = functions.https as unknown as { callable?: (name: string) => ((data: unknown) => Promise<unknown>) | undefined };
      const pushFunction = httpsAny.callable ? httpsAny.callable('notifications-sendDirectPush') : undefined;
      if (pushFunction) {
        await pushFunction({
          userId: reminder.userId,
          title,
          body,
          data: {
            reminderId: reminder.id,
            type: 'payment_reminder',
            urgency: reminder.urgency,
          },
          category: 'reminder',
          priority: reminder.urgency === 'urgent' ? 'high' : 'default',
        });
      }
    } catch (pushError) {
      console.warn('⚠️ [ScheduledReminders] Push notification function not available:', pushError);
    }
    
    // Send email if user has email and preferences allow
    if (userData.email && userData.preferences?.notifications?.email !== false) {
      try {
        const emailHttps = functions.https as unknown as { callable?: (name: string) => ((data: unknown) => Promise<unknown>) | undefined };
        const emailFunction = emailHttps.callable ? emailHttps.callable('notifications-sendTransactionalEmail') : undefined;
        if (emailFunction) {
          await emailFunction({
            userId: reminder.userId,
            recipientName: userData.name || 'there',
            email: userData.email,
            subject: title,
            body: `Hi ${userData.name || 'there'},\n\n${body}\n\nYou can view and manage this reminder in the Finora app.\n\nThanks,\nThe Finora Team`,
            context: 'payment_reminder',
            metadata: {
              reminderId: reminder.id,
              urgency: reminder.urgency,
            },
          });
        }
      } catch (emailError) {
        console.warn('⚠️ [ScheduledReminders] Email notification function not available:', emailError);
      }
    }
  } catch (error) {
    console.error('❌ [ScheduledReminders] Failed to send payment reminder notification:', error);
    throw error;
  }
}

/**
 * Send settlement reminder notification
 */
async function sendSettlementReminderNotification(reminder: SettlementReminder): Promise<void> {
  try {
    // Get user who owes (fromUserId)
    const userDoc = await admin.firestore().collection('users').doc(reminder.fromUserId).get();
    const userData = userDoc.data();
    
    if (!userData) {
      throw new Error('User not found');
    }
    
    // Get creditor name (toUserId)
    const creditorDoc = await admin.firestore().collection('users').doc(reminder.toUserId).get();
    const creditorName = creditorDoc.data()?.name || 'a friend';
    
    const title = getSettlementReminderTitle(reminder.reminderType);
    const body = generateSettlementReminderMessage(reminder.amount, reminder.currency, creditorName, reminder.reminderType);
    
    // Create notification document
    await admin.firestore().collection('notifications').add({
      userId: reminder.fromUserId,
      title,
      body,
      type: 'settlement_reminder',
      data: {
        reminderId: reminder.id,
        type: 'settlement_reminder',
        fromUserId: reminder.fromUserId,
        toUserId: reminder.toUserId,
        amount: reminder.amount,
        currency: reminder.currency,
        reminderType: reminder.reminderType,
      },
      isRead: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    
    // Send push notification
    try {
      const httpsAny = functions.https as unknown as { callable?: (name: string) => ((data: unknown) => Promise<unknown>) | undefined };
      const pushFunction = httpsAny.callable ? httpsAny.callable('notifications-sendDirectPush') : undefined;
      if (pushFunction) {
        await pushFunction({
          userId: reminder.fromUserId,
          title,
          body,
          data: {
            reminderId: reminder.id,
            type: 'settlement_reminder',
            reminderType: reminder.reminderType,
          },
          category: 'reminder',
          priority: reminder.reminderType === 'urgent' ? 'high' : 'default',
        });
      }
    } catch (pushError) {
      console.warn('⚠️ [ScheduledReminders] Push notification failed:', pushError);
    }
    
    // Send email if enabled
    if (userData.email && userData.preferences?.notifications?.email !== false) {
      try {
        const emailHttps = functions.https as unknown as { callable?: (name: string) => ((data: unknown) => Promise<unknown>) | undefined };
        const emailFunction = emailHttps.callable ? emailHttps.callable('notifications-sendTransactionalEmail') : undefined;
        if (emailFunction) {
          await emailFunction({
            userId: reminder.fromUserId,
            recipientName: userData.name || 'there',
            email: userData.email,
            subject: title,
            body: `Hi ${userData.name || 'there'},\n\n${body}\n\nYou can settle this payment in the Finora app.\n\nThanks,\nThe Finora Team`,
            context: 'settlement_reminder',
            metadata: {
              reminderId: reminder.id,
              reminderType: reminder.reminderType,
            },
          });
        }
      } catch (emailError) {
        console.warn('⚠️ [ScheduledReminders] Email notification failed:', emailError);
      }
    }
  } catch (error) {
    console.error('❌ [ScheduledReminders] Failed to send settlement reminder notification:', error);
    throw error;
  }
}

/**
 * Calculate next reminder time based on urgency
 */
function calculateNextReminderTime(reminder: SettlementReminder): admin.firestore.Timestamp {
  const now = Date.now();
  let hoursUntilNext = 72; // Default: 3 days
  
  if (reminder.reminderType === 'gentle') {
    hoursUntilNext = 72; // 3 days
  } else if (reminder.reminderType === 'normal') {
    hoursUntilNext = 48; // 2 days
  } else if (reminder.reminderType === 'urgent') {
    hoursUntilNext = 24; // 1 day
  }
  
  // Escalate if many reminders sent
  if (reminder.remindersSent >= 3) {
    hoursUntilNext = Math.max(12, hoursUntilNext / 2);
  }
  
  return admin.firestore.Timestamp.fromMillis(now + hoursUntilNext * 60 * 60 * 1000);
}

/**
 * Escalate urgency based on number of reminders sent
 */
function escalateUrgency(current: 'gentle' | 'normal' | 'urgent', remindersSent: number): 'gentle' | 'normal' | 'urgent' {
  if (remindersSent >= 3) {
    return 'urgent';
  } else if (remindersSent >= 2) {
    return 'normal';
  }
  return current;
}

/**
 * Get reminder title based on urgency
 */
function getReminderTitle(urgency: 'gentle' | 'normal' | 'urgent'): string {
  switch (urgency) {
    case 'gentle':
      return '💙 Friendly Reminder';
    case 'normal':
      return '⏰ Payment Reminder';
    case 'urgent':
      return '⚠️ Payment Overdue';
    default:
      return 'Payment Reminder';
  }
}

/**
 * Get settlement reminder title
 */
function getSettlementReminderTitle(reminderType: 'gentle' | 'normal' | 'urgent'): string {
  switch (reminderType) {
    case 'gentle':
      return '💙 Settlement Reminder';
    case 'normal':
      return '⏰ Settlement Due Soon';
    case 'urgent':
      return '⚠️ Settlement Overdue';
    default:
      return 'Settlement Reminder';
  }
}

/**
 * Generate reminder message
 */
function generateReminderMessage(
  amount: number,
  currency: string,
  creditorName: string,
  urgency: 'gentle' | 'normal' | 'urgent'
): string {
  const formattedAmount = `${currency} ${amount.toFixed(2)}`;
  
  switch (urgency) {
    case 'gentle':
      return `Hey! Just a friendly reminder that you owe ${creditorName} ${formattedAmount}. No rush! 😊`;
    case 'normal':
      return `Reminder: You owe ${creditorName} ${formattedAmount}. Consider settling up when convenient.`;
    case 'urgent':
      return `Important: You owe ${creditorName} ${formattedAmount}. Please settle up soon.`;
    default:
      return `You owe ${creditorName} ${formattedAmount}.`;
  }
}

/**
 * Generate settlement reminder message
 */
function generateSettlementReminderMessage(
  amount: number,
  currency: string,
  creditorName: string,
  reminderType: 'gentle' | 'normal' | 'urgent'
): string {
  const formattedAmount = `${currency} ${amount.toFixed(2)}`;
  
  switch (reminderType) {
    case 'gentle':
      return `Just a friendly reminder: You have a pending settlement of ${formattedAmount} with ${creditorName}.`;
    case 'normal':
      return `Reminder: You have a settlement of ${formattedAmount} due with ${creditorName}. Please settle up soon.`;
    case 'urgent':
      return `Urgent: Your settlement of ${formattedAmount} with ${creditorName} is overdue. Please settle up immediately.`;
    default:
      return `You have a pending settlement of ${formattedAmount} with ${creditorName}.`;
  }
}

