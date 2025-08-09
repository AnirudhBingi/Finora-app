import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

// ===== RELIABILITY SCORE CALCULATION =====
export const calculateReliabilityScore = functions.firestore
  .document('expenses/{expenseId}')
  .onWrite(async (change, context) => {
    const expenseData = change.after.data();
    if (!expenseData) return;

    const userId = expenseData.createdBy;
    if (!userId) return;

    try {
      // Get user's recent activity
      const userExpenses = await admin.firestore()
        .collection('expenses')
        .where('createdBy', '==', userId)
        .where('status', '==', 'settled')
        .orderBy('settledAt', 'desc')
        .limit(50)
        .get();

      const userChores = await admin.firestore()
        .collection('chores')
        .where('assignedTo', '==', userId)
        .where('status', '==', 'completed')
        .orderBy('completedAt', 'desc')
        .limit(50)
        .get();

      // Calculate reliability score components
      const totalExpenses = userExpenses.size;
      const onTimePayments = userExpenses.docs.filter(doc => {
        const data = doc.data();
        const dueDate = data.dueDate?.toDate();
        const settledAt = data.settledAt?.toDate();
        return dueDate && settledAt && settledAt <= dueDate;
      }).length;

      const totalChores = userChores.size;
      const completedChores = userChores.docs.filter(doc => {
        const data = doc.data();
        return data.status === 'completed';
      }).length;

      // Calculate scores (0-100)
      const paymentScore = totalExpenses > 0 ? (onTimePayments / totalExpenses) * 100 : 0;
      const choreScore = totalChores > 0 ? (completedChores / totalChores) * 100 : 0;
      
      // Weighted average (payment: 35%, chores: 25%, rideshare: 25%, disputes: 15%)
      const overallScore = (paymentScore * 0.35) + (choreScore * 0.25) + (85 * 0.25) + (90 * 0.15);

      // Update reliability score
      await admin.firestore()
        .collection('reliability_scores')
        .doc(userId)
        .set({
          userId,
          score: Math.round(overallScore),
          paymentScore: Math.round(paymentScore),
          choreScore: Math.round(choreScore),
          rideshareScore: 85, // Mock data
          disputeScore: 90, // Mock data
          totalPayments: totalExpenses,
          onTimePayments,
          totalChores,
          completedChores,
          totalRides: 10, // Mock data
          onTimeRides: 9, // Mock data
          totalDisputes: 0, // Mock data
          resolvedDisputes: 0, // Mock data
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });

      // Check for badge eligibility
      await checkBadgeEligibility(userId, Math.round(overallScore));

    } catch (error) {
      console.error('Error calculating reliability score:', error);
    }
  });

// ===== BADGE AWARDING =====
async function checkBadgeEligibility(userId: string, score: number) {
  try {
    const userDoc = await admin.firestore().collection('users').doc(userId).get();
    const userData = userDoc.data();
    
    if (!userData) return;

    const badges = [];

    // Check for reliability score badges
    if (score >= 90) {
      badges.push({
        type: 'achievement',
        name: 'Top Performer',
        description: 'Maintained a reliability score of 90+',
        icon: 'star',
        category: 'top_helper'
      });
    } else if (score >= 80) {
      badges.push({
        type: 'achievement',
        name: 'Reliable Member',
        description: 'Maintained a reliability score of 80+',
        icon: 'checkmark-circle',
        category: 'reliable_payer'
      });
    }

    // Check for activity badges
    const userExpenses = await admin.firestore()
      .collection('expenses')
      .where('createdBy', '==', userId)
      .where('status', '==', 'settled')
      .get();

    if (userExpenses.size >= 50) {
      badges.push({
        type: 'achievement',
        name: 'Active Member',
        description: 'Completed 50+ transactions',
        icon: 'trending-up',
        category: 'top_helper'
      });
    }

    // Award badges
    for (const badge of badges) {
      await admin.firestore()
        .collection('community_badges')
        .add({
          userId,
          ...badge,
          earnedAt: admin.firestore.FieldValue.serverTimestamp(),
          isActive: true
        });

      // Send notification
      await sendNotification(userId, {
        title: 'New Badge Earned!',
        body: `Congratulations! You've earned the "${badge.name}" badge.`,
        type: 'badge',
        data: { badgeName: badge.name }
      });
    }

  } catch (error) {
    console.error('Error checking badge eligibility:', error);
  }
}

// ===== NOTIFICATION SENDING =====
export const sendNotification = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const { userId, notification } = data;

  try {
    // Get user's FCM token
    const userDoc = await admin.firestore().collection('users').doc(userId).get();
    const userData = userDoc.data();
    
    if (!userData?.fcmToken) {
      throw new functions.https.HttpsError('not-found', 'User FCM token not found');
    }

    // Send push notification
    const message = {
      token: userData.fcmToken,
      notification: {
        title: notification.title,
        body: notification.body
      },
      data: {
        type: notification.type,
        ...notification.data
      },
      android: {
        notification: {
          channelId: 'community'
        }
      },
      apns: {
        payload: {
          aps: {
            sound: 'default'
          }
        }
      }
    };

    const response = await admin.messaging().send(message);
    console.log('Successfully sent notification:', response);

    // Store notification in Firestore
    await admin.firestore()
      .collection('notifications')
      .add({
        userId,
        title: notification.title,
        body: notification.body,
        type: notification.type,
        data: notification.data,
        isRead: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });

    return { success: true };

  } catch (error) {
    console.error('Error sending notification:', error);
    throw new functions.https.HttpsError('internal', 'Failed to send notification');
  }
});

// ===== MARKETPLACE TRANSACTION PROCESSING =====
export const processMarketplaceTransaction = functions.firestore
  .document('marketplace_transactions/{transactionId}')
  .onCreate(async (snap, context) => {
    const transactionData = snap.data();
    
    try {
      // Update item status
      await admin.firestore()
        .collection('marketplace_items')
        .doc(transactionData.itemId)
        .update({
          status: 'sold',
          soldAt: admin.firestore.FieldValue.serverTimestamp(),
          soldTo: transactionData.buyerId
        });

      // Send notifications
      await sendNotification(transactionData.sellerId, {
        title: 'Item Sold!',
        body: `Your item "${transactionData.itemTitle}" has been sold.`,
        type: 'payment',
        data: { transactionId: context.params.transactionId }
      });

      await sendNotification(transactionData.buyerId, {
        title: 'Purchase Confirmed',
        body: `Your purchase of "${transactionData.itemTitle}" has been confirmed.`,
        type: 'payment',
        data: { transactionId: context.params.transactionId }
      });

    } catch (error) {
      console.error('Error processing marketplace transaction:', error);
    }
  });

// ===== LEADERBOARD UPDATES =====
export const updateLeaderboards = functions.pubsub
  .schedule('every 1 hours')
  .onRun(async (context) => {
    try {
      // Update global leaderboard
      const globalScores = await admin.firestore()
        .collection('reliability_scores')
        .orderBy('score', 'desc')
        .limit(100)
        .get();

      const globalEntries = globalScores.docs.map((doc, index) => ({
        userId: doc.id,
        userName: doc.data().userName || 'Unknown User',
        score: doc.data().score,
        rank: index + 1
      }));

      await admin.firestore()
        .collection('community_leaderboards')
        .doc('global')
        .set({
          type: 'global',
          filter: '',
          entries: globalEntries,
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

      // Update university leaderboards (mock data)
      const universities = ['MIT', 'Stanford', 'Harvard', 'UC Berkeley'];
      for (const university of universities) {
        const universityScores = globalEntries.slice(0, 50).map((entry, index) => ({
          ...entry,
          rank: index + 1
        }));

        await admin.firestore()
          .collection('community_leaderboards')
          .doc(`university_${university.toLowerCase().replace(' ', '_')}`)
          .set({
            type: 'university',
            filter: university,
            entries: universityScores,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
          });
      }

    } catch (error) {
      console.error('Error updating leaderboards:', error);
    }
  });

// ===== FRIEND REQUEST HANDLING =====
export const handleFriendRequest = functions.firestore
  .document('friend_requests/{requestId}')
  .onUpdate(async (change, context) => {
    const beforeData = change.before.data();
    const afterData = change.after.data();

    // Check if request was accepted
    if (beforeData.status === 'pending' && afterData.status === 'accepted') {
      try {
        // Create friendship
        await admin.firestore()
          .collection('friendships')
          .add({
            user1Id: afterData.fromUserId,
            user2Id: afterData.toUserId,
            status: 'active',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            lastInteractionAt: admin.firestore.FieldValue.serverTimestamp()
          });

        // Send notification to requester
        await sendNotification(afterData.fromUserId, {
          title: 'Friend Request Accepted',
          body: `${afterData.toUserName} accepted your friend request!`,
          type: 'community',
          data: { communityType: 'friend_request' }
        });

      } catch (error) {
        console.error('Error handling friend request:', error);
      }
    }
  }); 