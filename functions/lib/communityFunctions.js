"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.suggestFriends = exports.trackUserActivity = exports.generateCommunityInsights = exports.findCommunityMatches = exports.calculateReliabilityScore = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
// ===== RELIABILITY SCORE CALCULATION =====
exports.calculateReliabilityScore = functions.firestore
    .document('expenses/{expenseId}')
    .onWrite(async (change, context) => {
    const expenseData = change.after.data();
    if (!expenseData)
        return;
    const userId = expenseData.paidBy || expenseData.createdBy;
    if (!userId)
        return;
    try {
        console.log('🔄 Calculating reliability score for user:', userId);
        // Get user's recent activity
        const userExpenses = await admin.firestore()
            .collection('expenses')
            .where('paidBy', '==', userId)
            .orderBy('createdAt', 'desc')
            .limit(100)
            .get();
        const userChores = await admin.firestore()
            .collection('chores')
            .where('assignedTo', '==', userId)
            .orderBy('createdAt', 'desc')
            .limit(100)
            .get();
        const userRides = await admin.firestore()
            .collection('rideshares')
            .where('driverId', '==', userId)
            .orderBy('createdAt', 'desc')
            .limit(100)
            .get();
        const userTransactions = await admin.firestore()
            .collection('transactions')
            .where('fromUserId', '==', userId)
            .orderBy('date', 'desc')
            .limit(100)
            .get();
        // Calculate real reliability score components
        const totalExpenses = userExpenses.size;
        const onTimePayments = userExpenses.docs.filter((doc) => {
            var _a, _b;
            const data = doc.data();
            const dueDate = (_a = data.dueDate) === null || _a === void 0 ? void 0 : _a.toDate();
            const settledAt = (_b = data.settledAt) === null || _b === void 0 ? void 0 : _b.toDate();
            return dueDate && settledAt && settledAt <= dueDate;
        }).length;
        const totalChores = userChores.size;
        const completedChores = userChores.docs.filter((doc) => {
            const data = doc.data();
            return data.status === 'completed';
        }).length;
        const totalRides = userRides.size;
        const onTimeRides = userRides.docs.filter((doc) => {
            const data = doc.data();
            return data.isSettled && !data.isLate;
        }).length;
        // Calculate real dispute data
        const totalDisputes = userTransactions.docs.filter((doc) => {
            const data = doc.data();
            return data.status === 'disputed' || data.status === 'pending_resolution';
        }).length;
        const resolvedDisputes = userTransactions.docs.filter((doc) => {
            const data = doc.data();
            return data.status === 'resolved';
        }).length;
        // Calculate scores (0-100)
        const paymentScore = totalExpenses > 0 ? (onTimePayments / totalExpenses) * 100 : 0;
        const choreScore = totalChores > 0 ? (completedChores / totalChores) * 100 : 0;
        const rideshareScore = totalRides > 0 ? (onTimeRides / totalRides) * 100 : 0;
        const disputeScore = totalDisputes > 0 ? ((totalDisputes - resolvedDisputes) / totalDisputes) * 100 : 100;
        // Weighted average (payment: 35%, chores: 25%, rideshare: 25%, disputes: 15%)
        const overallScore = (paymentScore * 0.35) + (choreScore * 0.25) + (rideshareScore * 0.25) + (disputeScore * 0.15);
        // Update reliability score with real data
        await admin.firestore()
            .collection('reliability_scores')
            .doc(userId)
            .set({
            userId,
            score: Math.round(overallScore),
            paymentScore: Math.round(paymentScore),
            choreScore: Math.round(choreScore),
            rideshareScore: Math.round(rideshareScore),
            disputeScore: Math.round(disputeScore),
            totalPayments: totalExpenses,
            onTimePayments,
            totalChores,
            completedChores,
            totalRides,
            onTimeRides,
            totalDisputes,
            resolvedDisputes,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
        // Update user document with reliability score
        await admin.firestore()
            .collection('users')
            .doc(userId)
            .update({
            reliabilityScore: Math.round(overallScore),
            lastReliabilityUpdate: admin.firestore.FieldValue.serverTimestamp()
        });
        console.log('✅ Reliability score calculated:', Math.round(overallScore));
        // Check for badge eligibility
        await checkBadgeEligibility(userId, Math.round(overallScore));
    }
    catch (error) {
        console.error('❌ Error calculating reliability score:', error);
    }
});
// ===== BADGE AWARDING =====
async function checkBadgeEligibility(userId, score) {
    try {
        console.log('🔄 Checking badge eligibility for user:', userId, 'score:', score);
        const userDoc = await admin.firestore().collection('users').doc(userId).get();
        const userData = userDoc.data();
        if (!userData)
            return;
        const badges = [];
        // Check for reliability score badges
        if (score >= 95) {
            badges.push({
                type: 'achievement',
                name: 'Excellence Award',
                description: 'Maintained a reliability score of 95+',
                icon: 'trophy',
                category: 'excellent_reliability'
            });
        }
        else if (score >= 90) {
            badges.push({
                type: 'achievement',
                name: 'Top Performer',
                description: 'Maintained a reliability score of 90+',
                icon: 'star',
                category: 'top_performer'
            });
        }
        else if (score >= 80) {
            badges.push({
                type: 'achievement',
                name: 'Reliable Member',
                description: 'Maintained a reliability score of 80+',
                icon: 'checkmark-circle',
                category: 'reliable_member'
            });
        }
        // Award badges if eligible
        for (const badge of badges) {
            await awardBadgeToUser(userId, badge);
        }
    }
    catch (error) {
        console.error('❌ Error checking badge eligibility:', error);
    }
}
// Award badge to user
async function awardBadgeToUser(userId, badgeData) {
    try {
        // Check if user already has this badge
        const existingBadge = await admin.firestore()
            .collection('badges')
            .where('userId', '==', userId)
            .where('category', '==', badgeData.category)
            .where('isActive', '==', true)
            .get();
        if (!existingBadge.empty) {
            console.log('ℹ️ User already has badge:', badgeData.category);
            return;
        }
        // Create new badge
        await admin.firestore()
            .collection('badges')
            .add({
            userId,
            type: badgeData.type,
            name: badgeData.name,
            description: badgeData.description,
            icon: badgeData.icon,
            category: badgeData.category,
            earnedAt: admin.firestore.FieldValue.serverTimestamp(),
            isActive: true,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
        console.log('✅ Badge awarded:', badgeData.name, 'to user:', userId);
        // Send notification to user
        await sendBadgeNotification(userId, badgeData);
    }
    catch (error) {
        console.error('❌ Error awarding badge:', error);
    }
}
// Send badge notification
async function sendBadgeNotification(userId, badgeData) {
    try {
        await admin.firestore()
            .collection('notifications')
            .add({
            userId,
            title: 'New Badge Earned! 🏆',
            body: `Congratulations! You've earned the "${badgeData.name}" badge.`,
            type: 'badge_earned',
            data: {
                badgeId: badgeData.category,
                badgeName: badgeData.name,
                badgeIcon: badgeData.icon
            },
            isRead: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
        console.log('✅ Badge notification sent to user:', userId);
    }
    catch (error) {
        console.error('❌ Error sending badge notification:', error);
    }
}
// ===== COMMUNITY MATCHING =====
exports.findCommunityMatches = functions.https.onCall(async (data, context) => {
    try {
        const { userId, location, useCase, maxResults = 10 } = data;
        if (!context.auth) {
            throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
        }
        console.log('🔄 Finding community matches for user:', userId);
        // Get user's current data
        const userDoc = await admin.firestore().collection('users').doc(userId).get();
        if (!userDoc.exists) {
            throw new functions.https.HttpsError('not-found', 'User not found');
        }
        const userData = userDoc.data();
        if (!userData) {
            throw new functions.https.HttpsError('internal', 'User data is unavailable');
        }
        const userLocation = location || (userData === null || userData === void 0 ? void 0 : userData.location);
        const userUseCase = useCase || (userData === null || userData === void 0 ? void 0 : userData.useCase);
        if (!userLocation || !userUseCase) {
            throw new functions.https.HttpsError('invalid-argument', 'Location and use case required');
        }
        // Find users with similar characteristics
        const matchesQuery = await admin.firestore()
            .collection('users')
            .where('isActive', '==', true)
            .where('location', '==', userLocation)
            .where('useCase', '==', userUseCase)
            .limit(maxResults)
            .get();
        const matches = [];
        for (const doc of matchesQuery.docs) {
            const matchData = doc.data();
            if (!matchData) {
                continue;
            }
            if (doc.id === userId)
                continue; // Skip self
            // Calculate match score based on various factors
            const matchScore = calculateMatchScore(userData, matchData);
            matches.push({
                userId: doc.id,
                name: matchData.name,
                email: matchData.email,
                location: matchData.location,
                useCase: matchData.useCase,
                reliabilityScore: matchData.reliabilityScore || 75,
                matchScore,
                profilePicture: matchData.profilePicture,
                lastActiveAt: matchData.lastActiveAt
            });
        }
        // Sort by match score
        matches.sort((a, b) => b.matchScore - a.matchScore);
        console.log('✅ Found', matches.length, 'community matches');
        return { matches };
    }
    catch (error) {
        console.error('❌ Error finding community matches:', error);
        throw new functions.https.HttpsError('internal', 'Failed to find community matches');
    }
});
// Calculate match score between two users
function calculateMatchScore(user1, user2) {
    let score = 0;
    // Location match (40 points)
    if (user1.location === user2.location) {
        score += 40;
    }
    // Use case match (30 points)
    if (user1.useCase === user2.useCase) {
        score += 30;
    }
    // Similar reliability score (20 points)
    const scoreDiff = Math.abs((user1.reliabilityScore || 75) - (user2.reliabilityScore || 75));
    if (scoreDiff <= 10)
        score += 20;
    else if (scoreDiff <= 20)
        score += 10;
    // Similar activity level (10 points)
    const user1Activity = (user1.totalExpenses || 0) + (user1.totalChores || 0);
    const user2Activity = (user2.totalExpenses || 0) + (user2.totalChores || 0);
    const activityDiff = Math.abs(user1Activity - user2Activity);
    if (activityDiff <= 5)
        score += 10;
    else if (activityDiff <= 15)
        score += 5;
    return Math.min(100, score);
}
// ===== COMMUNITY INSIGHTS =====
exports.generateCommunityInsights = functions.pubsub.schedule('every 24 hours').onRun(async (context) => {
    try {
        console.log('🔄 Generating community insights...');
        // Get all active users
        const usersSnapshot = await admin.firestore()
            .collection('users')
            .where('isActive', '==', true)
            .get();
        const insights = {
            totalUsers: usersSnapshot.size,
            averageReliabilityScore: 0,
            topCategories: [],
            locationDistribution: {},
            useCaseDistribution: {},
            generatedAt: admin.firestore.FieldValue.serverTimestamp()
        };
        let totalScore = 0;
        const categories = {};
        const locations = {};
        const useCases = {};
        usersSnapshot.forEach((doc) => {
            var _a;
            const userData = doc.data();
            // Calculate total reliability score
            totalScore += userData.reliabilityScore || 75;
            // Count categories
            if ((_a = userData.preferences) === null || _a === void 0 ? void 0 : _a.currency) {
                categories[userData.preferences.currency] = (categories[userData.preferences.currency] || 0) + 1;
            }
            // Count locations
            if (userData.location) {
                locations[userData.location] = (locations[userData.location] || 0) + 1;
            }
            // Count use cases
            if (userData.useCase) {
                useCases[userData.useCase] = (useCases[userData.useCase] || 0) + 1;
            }
        });
        // Calculate averages and distributions
        insights.averageReliabilityScore = Math.round(totalScore / usersSnapshot.size);
        insights.topCategories = Object.entries(categories)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5)
            .map(([category, count]) => ({ category, count: count }));
        insights.locationDistribution = locations;
        insights.useCaseDistribution = useCases;
        // Save insights
        await admin.firestore()
            .collection('communityInsights')
            .add(insights);
        console.log('✅ Community insights generated and saved');
    }
    catch (error) {
        console.error('❌ Error generating community insights:', error);
    }
});
// ===== USER ACTIVITY TRACKING =====
exports.trackUserActivity = functions.firestore
    .document('users/{userId}')
    .onUpdate(async (change, context) => {
    const newData = change.after.data();
    const previousData = change.before.data();
    if (!newData || !previousData)
        return;
    const userId = context.params.userId;
    try {
        // Track significant changes
        const changes = [];
        if (newData.reliabilityScore !== previousData.reliabilityScore) {
            changes.push({
                type: 'reliability_score_change',
                oldValue: previousData.reliabilityScore,
                newValue: newData.reliabilityScore,
                timestamp: admin.firestore.FieldValue.serverTimestamp()
            });
        }
        if (newData.location !== previousData.location) {
            changes.push({
                type: 'location_change',
                oldValue: previousData.location,
                newValue: newData.location,
                timestamp: admin.firestore.FieldValue.serverTimestamp()
            });
        }
        if (newData.useCase !== previousData.useCase) {
            changes.push({
                type: 'use_case_change',
                oldValue: previousData.useCase,
                newValue: newData.useCase,
                timestamp: admin.firestore.FieldValue.serverTimestamp()
            });
        }
        // Save activity log if there are changes
        if (changes.length > 0) {
            await admin.firestore()
                .collection('userActivityLogs')
                .add({
                userId,
                changes,
                timestamp: admin.firestore.FieldValue.serverTimestamp()
            });
        }
    }
    catch (error) {
        console.error('❌ Error tracking user activity:', error);
    }
});
// ===== AUTOMATIC FRIEND SUGGESTIONS =====
exports.suggestFriends = functions.pubsub.schedule('every 12 hours').onRun(async (context) => {
    try {
        console.log('🔄 Generating friend suggestions...');
        // Get users who haven't received suggestions recently
        const usersSnapshot = await admin.firestore()
            .collection('users')
            .where('isActive', '==', true)
            .get();
        for (const userDoc of usersSnapshot.docs) {
            const userId = userDoc.id;
            const userData = userDoc.data();
            if (!userData) {
                continue;
            }
            // Skip if user already has many friends
            const friendsSnapshot = await admin.firestore()
                .collection('friendships')
                .where('userId', '==', userId)
                .where('status', '==', 'accepted')
                .get();
            if (friendsSnapshot.size >= 20)
                continue; // Skip users with many friends
            // Find potential friends
            const suggestions = await findPotentialFriends(userId, userData);
            if (suggestions.length > 0) {
                // Save suggestions
                await admin.firestore()
                    .collection('friendSuggestions')
                    .doc(userId)
                    .set({
                    suggestions,
                    generatedAt: admin.firestore.FieldValue.serverTimestamp(),
                    expiresAt: admin.firestore.Timestamp.fromDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
                    )
                });
            }
        }
        console.log('✅ Friend suggestions generated');
    }
    catch (error) {
        console.error('❌ Error generating friend suggestions:', error);
    }
});
// Find potential friends for a user
async function findPotentialFriends(userId, userData) {
    try {
        const suggestions = [];
        // Find users with similar characteristics
        const potentialFriends = await admin.firestore()
            .collection('users')
            .where('isActive', '==', true)
            .where('location', '==', userData.location)
            .limit(10)
            .get();
        for (const doc of potentialFriends.docs) {
            if (doc.id === userId)
                continue; // Skip self
            const friendData = doc.data();
            if (!friendData) {
                continue;
            }
            // Check if already friends or have pending requests
            const existingFriendship = await admin.firestore()
                .collection('friendships')
                .where('userId', '==', userId)
                .where('friendId', '==', doc.id)
                .get();
            if (!existingFriendship.empty)
                continue; // Skip existing relationships
            // Calculate compatibility score
            const compatibilityScore = calculateCompatibilityScore(userData, friendData);
            if (compatibilityScore >= 70) { // Only suggest highly compatible users
                suggestions.push({
                    userId: doc.id,
                    name: friendData.name,
                    email: friendData.email,
                    location: friendData.location,
                    useCase: friendData.useCase,
                    reliabilityScore: friendData.reliabilityScore || 75,
                    compatibilityScore,
                    profilePicture: friendData.profilePicture
                });
            }
        }
        // Sort by compatibility score
        suggestions.sort((a, b) => b.compatibilityScore - a.compatibilityScore);
        return suggestions.slice(0, 5); // Return top 5 suggestions
    }
    catch (error) {
        console.error('❌ Error finding potential friends:', error);
        return [];
    }
}
// Calculate compatibility score between two users
function calculateCompatibilityScore(user1, user2) {
    var _a, _b;
    let score = 0;
    // Location match (30 points)
    if (user1.location === user2.location) {
        score += 30;
    }
    // Use case match (25 points)
    if (user1.useCase === user2.useCase) {
        score += 25;
    }
    // Similar reliability score (20 points)
    const scoreDiff = Math.abs((user1.reliabilityScore || 75) - (user2.reliabilityScore || 75));
    if (scoreDiff <= 10)
        score += 20;
    else if (scoreDiff <= 20)
        score += 10;
    // Similar preferences (15 points)
    if (((_a = user1.preferences) === null || _a === void 0 ? void 0 : _a.currency) === ((_b = user2.preferences) === null || _b === void 0 ? void 0 : _b.currency)) {
        score += 15;
    }
    // Activity level compatibility (10 points)
    const user1Activity = (user1.totalExpenses || 0) + (user1.totalChores || 0);
    const user2Activity = (user2.totalExpenses || 0) + (user2.totalChores || 0);
    const activityDiff = Math.abs(user1Activity - user2Activity);
    if (activityDiff <= 5)
        score += 10;
    else if (activityDiff <= 15)
        score += 5;
    return Math.min(100, score);
}
//# sourceMappingURL=communityFunctions.js.map