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
exports.calculateFinancialHealth = exports.getUserFinancialOverview = exports.onSettlementUpdate = exports.calculateSettlementAnalytics = exports.calculateCommunityStats = exports.scheduledFinancialHealthCalculation = exports.calculatePersonalFinancialHealth = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const REGION = 'us-central1';
const MAX_EXPENSE_DOCS = 720;
const DEFAULT_TIMEFRAME_DAYS = 180;
// Performance monitoring thresholds
const EXECUTION_TIME_WARNING_MS = 5000; // 5 seconds - log warning
const EXECUTION_TIME_ERROR_MS = 10000; // 10 seconds - log error
const ERROR_RATE_THRESHOLD = 0.05; // 5% error rate threshold
if (!admin.apps.length) {
    admin.initializeApp();
}
async function logPerformanceMetrics(functionName, metrics) {
    try {
        const db = admin.firestore();
        const metricsRef = db.collection('cloudFunctionMetrics').doc(functionName);
        // Get current metrics or initialize
        const metricsDoc = await metricsRef.get();
        const docData = metricsDoc.exists ? metricsDoc.data() : undefined;
        const currentData = docData || {
            totalInvocations: 0,
            totalErrors: 0,
            totalExecutionTime: 0,
            averageExecutionTime: 0,
            errorRate: 0,
            lastUpdated: admin.firestore.FieldValue.serverTimestamp(),
            recentExecutions: [],
            cacheHitRate: 0,
            totalCacheHits: 0,
        };
        // Update metrics
        const totalInvocations = (currentData.totalInvocations || 0) + 1;
        const totalErrors = metrics.success ? (currentData.totalErrors || 0) : (currentData.totalErrors || 0) + 1;
        const totalExecutionTime = (currentData.totalExecutionTime || 0) + metrics.executionTimeMs;
        const averageExecutionTime = totalExecutionTime / totalInvocations;
        const errorRate = totalErrors / totalInvocations;
        const totalCacheHits = metrics.cacheHit ? (currentData.totalCacheHits || 0) + 1 : (currentData.totalCacheHits || 0);
        const cacheHitRate = totalCacheHits / totalInvocations;
        // Keep last 100 executions for recent analysis
        const recentExecutions = [
            {
                executionTimeMs: metrics.executionTimeMs,
                success: metrics.success,
                errorCode: metrics.errorCode,
                cacheHit: metrics.cacheHit,
                expenseCount: metrics.expenseCount,
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
            },
            ...(currentData.recentExecutions || []).slice(0, 99), // Keep last 100
        ];
        // Log warning if execution time exceeds thresholds
        if (metrics.executionTimeMs > EXECUTION_TIME_ERROR_MS) {
            console.error(`❌ [Performance] ${functionName} execution time CRITICAL: ${metrics.executionTimeMs}ms ` +
                `(threshold: ${EXECUTION_TIME_ERROR_MS}ms)`);
        }
        else if (metrics.executionTimeMs > EXECUTION_TIME_WARNING_MS) {
            console.warn(`⚠️ [Performance] ${functionName} execution time WARNING: ${metrics.executionTimeMs}ms ` +
                `(threshold: ${EXECUTION_TIME_WARNING_MS}ms)`);
        }
        // Log warning if error rate exceeds threshold
        if (errorRate > ERROR_RATE_THRESHOLD && totalInvocations > 20) {
            console.warn(`⚠️ [Performance] ${functionName} error rate WARNING: ${(errorRate * 100).toFixed(1)}% ` +
                `(threshold: ${(ERROR_RATE_THRESHOLD * 100)}%)`);
        }
        // Update document
        await metricsRef.set(Object.assign(Object.assign({}, currentData), { totalInvocations,
            totalErrors,
            totalExecutionTime,
            averageExecutionTime,
            errorRate,
            cacheHitRate,
            totalCacheHits,
            recentExecutions, lastUpdated: admin.firestore.FieldValue.serverTimestamp() }), { merge: true });
        // Log summary every 50 invocations
        if (totalInvocations % 50 === 0) {
            console.log(`📊 [Performance] ${functionName} metrics: ` +
                `avg: ${Math.round(averageExecutionTime)}ms, ` +
                `error rate: ${(errorRate * 100).toFixed(1)}%, ` +
                `cache hit: ${(cacheHitRate * 100).toFixed(1)}%`);
        }
    }
    catch (error) {
        // Don't fail the function if metrics logging fails
        console.warn('⚠️ [Performance] Failed to log performance metrics:', error);
    }
}
const toNumber = (value, fallback = 0) => {
    if (typeof value === 'number' && Number.isFinite(value)) {
        return value;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
};
const toStringSafe = (value, fallback = 'general') => {
    if (typeof value === 'string' && value.trim().length > 0) {
        return value;
    }
    return fallback;
};
const toDate = (value) => {
    if (value instanceof Date) {
        return value;
    }
    if (value &&
        typeof value === 'object' &&
        'toDate' in value &&
        typeof value.toDate === 'function') {
        try {
            const converted = value.toDate();
            if (converted instanceof Date && !isNaN(converted.getTime())) {
                return converted;
            }
        }
        catch (_a) {
            // fall through
        }
    }
    const parsed = new Date(value);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
};
const clampPercentage = (value) => {
    if (!Number.isFinite(value)) {
        return 0;
    }
    return Math.max(0, Math.min(100, value));
};
const calculateBudgetAdherenceScore = (expenses, budgets) => {
    if (budgets.length === 0) {
        return 50;
    }
    let totalScore = 0;
    let countedBudgets = 0;
    budgets.forEach((budget) => {
        if (!budget || budget.limit <= 0) {
            return;
        }
        const categoryExpenses = expenses
            .filter((expense) => expense.type === 'expense' && expense.category === budget.category)
            .reduce((sum, expense) => sum + expense.amount, 0);
        const percentage = (categoryExpenses / budget.limit) * 100;
        let score = 100;
        if (percentage > 110) {
            score = Math.max(0, 100 - (percentage - 110) * 2);
        }
        else if (percentage < 90) {
            score = Math.max(60, 100 - (90 - percentage));
        }
        totalScore += clampPercentage(score);
        countedBudgets += 1;
    });
    if (countedBudgets === 0) {
        return 50;
    }
    return totalScore / countedBudgets;
};
const buildFinancialHealthScore = (expenses, budgets) => {
    const income = expenses.filter((e) => e.type === 'income').reduce((sum, expense) => sum + expense.amount, 0);
    const totalExpenses = expenses
        .filter((e) => e.type === 'expense')
        .reduce((sum, expense) => sum + expense.amount, 0);
    const savingsRateRaw = income > 0 ? ((income - totalExpenses) / income) * 100 : 0;
    const savingsScore = clampPercentage(savingsRateRaw * 2);
    const budgetScore = clampPercentage(calculateBudgetAdherenceScore(expenses, budgets));
    const spendingRatio = income > 0 ? (totalExpenses / income) * 100 : 100;
    const spendingScore = clampPercentage(100 - spendingRatio);
    const overall = clampPercentage(Math.round(savingsScore * 0.4 + budgetScore * 0.3 + spendingScore * 0.3));
    return {
        overall,
        spending: spendingScore,
        savings: savingsScore,
        budgeting: budgetScore,
        trends: {
            spendingTrend: spendingRatio < 70 ? 'improving' : spendingRatio < 90 ? 'stable' : 'declining',
            savingsTrend: savingsRateRaw > 20 ? 'improving' : savingsRateRaw > 10 ? 'stable' : 'declining',
            budgetAdherence: budgetScore > 80 ? 'excellent' : budgetScore > 60 ? 'good' : 'needs_work',
        },
    };
};
const buildTopCategories = (expenses, budgets) => {
    const expenseTotals = new Map();
    const totalExpenses = expenses
        .filter((expense) => expense.type === 'expense')
        .reduce((sum, expense) => sum + expense.amount, 0);
    expenses
        .filter((expense) => expense.type === 'expense')
        .forEach((expense) => {
        var _a;
        const current = (_a = expenseTotals.get(expense.category)) !== null && _a !== void 0 ? _a : 0;
        expenseTotals.set(expense.category, current + expense.amount);
    });
    const budgetsByCategory = new Map();
    budgets.forEach((budget) => {
        budgetsByCategory.set(budget.category, budget);
    });
    return Array.from(expenseTotals.entries())
        .map(([category, amount]) => {
        const budget = budgetsByCategory.get(category);
        let budgetStatus;
        if (budget && budget.limit > 0) {
            const percentage = (amount / budget.limit) * 100;
            if (percentage >= 110) {
                budgetStatus = 'over';
            }
            else if (percentage >= 90) {
                budgetStatus = 'near_limit';
            }
            else {
                budgetStatus = 'under';
            }
        }
        return {
            category,
            amount,
            percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
            trend: 'stable',
            budgetStatus,
        };
    })
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 4);
};
const buildMonthlyComparison = (expenses) => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const previousMonthDate = new Date(now);
    previousMonthDate.setMonth(now.getMonth() - 1);
    const isSameMonth = (date, month, year) => date.getMonth() === month && date.getFullYear() === year;
    const currentMonthExpenses = expenses.filter((expense) => isSameMonth(expense.date, currentMonth, currentYear));
    const previousMonthExpenses = expenses.filter((expense) => isSameMonth(expense.date, previousMonthDate.getMonth(), previousMonthDate.getFullYear()));
    const sumByType = (records, type) => records.filter((expense) => expense.type === type).reduce((sum, expense) => sum + expense.amount, 0);
    const currentIncome = sumByType(currentMonthExpenses, 'income');
    const currentExpenses = sumByType(currentMonthExpenses, 'expense');
    const previousIncome = sumByType(previousMonthExpenses, 'income');
    const previousExpenses = sumByType(previousMonthExpenses, 'expense');
    const currentSavings = currentIncome - currentExpenses;
    const previousSavings = previousIncome - previousExpenses;
    const percentageChange = (current, previous) => {
        if (previous === 0) {
            return current === 0 ? 0 : 100;
        }
        return ((current - previous) / Math.abs(previous)) * 100;
    };
    return {
        current: {
            income: currentIncome,
            expenses: currentExpenses,
            savings: currentSavings,
        },
        previous: {
            income: previousIncome,
            expenses: previousExpenses,
            savings: previousSavings,
        },
        changes: {
            income: percentageChange(currentIncome, previousIncome),
            expenses: percentageChange(currentExpenses, previousExpenses),
            savings: percentageChange(currentSavings, previousSavings),
        },
    };
};
const buildQuickStats = (expenses) => {
    const income = expenses.filter((expense) => expense.type === 'income').reduce((sum, expense) => sum + expense.amount, 0);
    const spending = expenses.filter((expense) => expense.type === 'expense').reduce((sum, expense) => sum + expense.amount, 0);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentSpending = expenses
        .filter((expense) => expense.type === 'expense' && expense.date >= thirtyDaysAgo)
        .reduce((sum, expense) => sum + expense.amount, 0);
    return {
        savingsRate: income > 0 ? clampPercentage(((income - spending) / income) * 100) : 0,
        averageDailySpending: recentSpending / 30,
        daysUntilNextIncome: null,
    };
};
/**
 * Calculate financial health and cache results
 * Can be called on-demand or scheduled
 */
exports.calculatePersonalFinancialHealth = functions
    .region(REGION)
    .https.onCall(async (data, context) => {
    var _a, _b, _c, _d;
    const startTime = Date.now();
    const functionName = 'calculatePersonalFinancialHealth';
    let metrics = {
        executionTimeMs: 0,
        success: false,
        cacheHit: false,
        expenseCount: 0,
        timestamp: new Date(),
    };
    try {
        const userId = typeof (data === null || data === void 0 ? void 0 : data.userId) === 'string' ? data.userId : null;
        if (!userId) {
            throw new functions.https.HttpsError('invalid-argument', 'A valid userId is required.');
        }
        if (!context.auth || context.auth.uid !== userId) {
            throw new functions.https.HttpsError('permission-denied', "Not authorized to access this user's analytics.");
        }
        const mode = (data === null || data === void 0 ? void 0 : data.mode) === 'home' ? 'home' : 'local';
        const forceRecalculate = (data === null || data === void 0 ? void 0 : data.forceRecalculate) === true;
        const db = admin.firestore();
        const cacheKey = `financialHealth_${userId}_${mode}`;
        const cacheDoc = db.collection('users').doc(userId).collection('analytics').doc('financialHealth');
        // Check cache if not forcing recalculation
        if (!forceRecalculate) {
            try {
                const cached = await cacheDoc.get();
                if (cached.exists) {
                    const cacheData = cached.data();
                    const cachedAt = ((_b = (_a = cacheData === null || cacheData === void 0 ? void 0 : cacheData.calculatedAt) === null || _a === void 0 ? void 0 : _a.toMillis) === null || _b === void 0 ? void 0 : _b.call(_a)) || 0;
                    const cacheAge = Date.now() - cachedAt;
                    const CACHE_TTL = 30 * 60 * 1000; // 30 minutes
                    if (cacheAge < CACHE_TTL && (cacheData === null || cacheData === void 0 ? void 0 : cacheData.mode) === mode) {
                        metrics.executionTimeMs = Date.now() - startTime;
                        metrics.success = true;
                        metrics.cacheHit = true;
                        metrics.expenseCount = ((_c = cacheData === null || cacheData === void 0 ? void 0 : cacheData.metadata) === null || _c === void 0 ? void 0 : _c.expenseCount) || 0;
                        // Log metrics asynchronously (don't wait)
                        logPerformanceMetrics(functionName, metrics).catch(() => { });
                        console.log(`✅ [Analytics] Using cached financial health for ${userId} (${Math.round(cacheAge / 1000)}s old)`);
                        return cacheData;
                    }
                }
            }
            catch (error) {
                console.warn('⚠️ [Analytics] Cache read failed, recalculating:', error);
            }
        }
        // Calculate fresh data
        const timeframeDaysRaw = typeof (data === null || data === void 0 ? void 0 : data.timeframeDays) === 'number' ? data.timeframeDays : DEFAULT_TIMEFRAME_DAYS;
        const timeframeDays = Math.max(30, Math.min(365, timeframeDaysRaw));
        const maxDocs = Math.max(100, Math.min(MAX_EXPENSE_DOCS, Number(data === null || data === void 0 ? void 0 : data.maxDocs) || MAX_EXPENSE_DOCS));
        const expenseQuery = db
            .collection('personalExpenses')
            .where('userId', '==', userId)
            .where('isHomeCountry', '==', mode === 'home')
            .orderBy('date', 'desc')
            .limit(maxDocs);
        const [expenseSnapshot, budgetsSnapshot, goalsSnapshot] = await Promise.all([
            expenseQuery.get(),
            db.collection('budgets').where('userId', '==', userId).get(),
            db.collection('financialGoals').where('userId', '==', userId).get(),
        ]);
        const timeframeCutoff = Date.now() - timeframeDays * 24 * 60 * 60 * 1000;
        const expenses = expenseSnapshot.docs
            .map((doc) => {
            var _a, _b;
            const raw = doc.data();
            const expenseType = raw.type === 'income' ? 'income' : 'expense';
            const expenseRecord = {
                amount: Math.abs(toNumber(raw.amount)),
                category: toStringSafe(raw.category),
                type: expenseType,
                date: toDate((_b = (_a = raw.date) !== null && _a !== void 0 ? _a : raw.createdAt) !== null && _b !== void 0 ? _b : new Date()),
            };
            return expenseRecord;
        })
            .filter((expense) => expense.date.getTime() >= timeframeCutoff);
        const budgets = budgetsSnapshot.docs
            .map((doc) => {
            const raw = doc.data();
            const category = toStringSafe(raw.category);
            const isHome = typeof raw.isHomeCountry === 'boolean'
                ? raw.isHomeCountry
                : typeof raw.mode === 'string'
                    ? raw.mode === 'home'
                    : category.endsWith(':home');
            const record = {
                category,
                limit: Math.max(0, toNumber(raw.limit)),
                spent: Math.max(0, toNumber(raw.spent)),
            };
            return {
                record,
                isHome,
            };
        })
            .filter((entry) => entry.isHome === (mode === 'home'))
            .map((entry) => entry.record);
        const goals = goalsSnapshot.docs
            .map((doc) => {
            const raw = doc.data();
            const category = toStringSafe(raw.category);
            const isHome = typeof raw.isHomeCountry === 'boolean'
                ? raw.isHomeCountry
                : typeof raw.mode === 'string'
                    ? raw.mode === 'home'
                    : category.endsWith(':home');
            const record = {
                category,
                targetAmount: Math.max(0, toNumber(raw.targetAmount)),
                currentAmount: Math.max(0, toNumber(raw.currentAmount)),
                status: typeof raw.status === 'string' ? raw.status : undefined,
            };
            return {
                record,
                isHome,
            };
        })
            .filter((entry) => entry.isHome === (mode === 'home'))
            .map((entry) => entry.record);
        const healthScore = buildFinancialHealthScore(expenses, budgets);
        const topCategories = buildTopCategories(expenses, budgets);
        const monthlyComparison = buildMonthlyComparison(expenses);
        const quickStats = buildQuickStats(expenses);
        const result = {
            mode,
            healthScore,
            topCategories,
            monthlyComparison,
            quickStats,
            metadata: {
                expenseCount: expenses.length,
                budgetCount: budgets.length,
                goalCount: goals.length,
                timeframeDays,
                generatedAt: new Date().toISOString(),
                source: 'cloud',
            },
        };
        // Cache the result
        try {
            await cacheDoc.set(Object.assign(Object.assign({}, result), { calculatedAt: admin.firestore.FieldValue.serverTimestamp(), cacheKey }));
            console.log(`✅ [Analytics] Cached financial health for ${userId}`);
        }
        catch (error) {
            console.warn('⚠️ [Analytics] Failed to cache result:', error);
        }
        // Log performance metrics
        metrics.executionTimeMs = Date.now() - startTime;
        metrics.success = true;
        metrics.cacheHit = false;
        metrics.expenseCount = result.metadata.expenseCount;
        logPerformanceMetrics(functionName, metrics).catch(() => { });
        return result;
    }
    catch (error) {
        // Log error metrics
        metrics.executionTimeMs = Date.now() - startTime;
        metrics.success = false;
        metrics.errorCode = (error === null || error === void 0 ? void 0 : error.code) || ((_d = error === null || error === void 0 ? void 0 : error.error) === null || _d === void 0 ? void 0 : _d.code) || 'unknown';
        logPerformanceMetrics(functionName, metrics).catch(() => { });
        // Re-throw error
        throw error;
    }
});
/**
 * Scheduled function to pre-calculate financial health for all active users
 * Runs daily at 2 AM UTC
 */
const BATCH_SIZE = 100; // Users per batch
const CONCURRENT_BATCHES = 5; // Process 5 users in parallel
const MAX_USERS_PER_RUN = 500; // Limit total users per scheduled run
/**
 * Process users in parallel batches with concurrency control
 */
async function processUsersInBatches(items, processor, concurrency) {
    let processed = 0;
    let errors = 0;
    // Process items in batches with concurrency limit
    for (let i = 0; i < items.length; i += concurrency) {
        const batch = items.slice(i, i + concurrency);
        const results = await Promise.allSettled(batch.map(item => processor(item)));
        results.forEach((result, index) => {
            if (result.status === 'fulfilled') {
                processed++;
            }
            else {
                errors++;
                console.error(`❌ [Analytics] Batch processing error for item ${i + index}:`, result.reason);
            }
        });
    }
    return { processed, errors };
}
exports.scheduledFinancialHealthCalculation = functions
    .region(REGION)
    .pubsub.schedule('0 2 * * *')
    .timeZone('UTC')
    .onRun(async (context) => {
    try {
        console.log('🔄 [Analytics] Starting scheduled financial health calculation...');
        const db = admin.firestore();
        // Get active users with pagination support
        let lastDoc = null;
        let totalProcessed = 0;
        let totalErrors = 0;
        let batchCount = 0;
        while (totalProcessed < MAX_USERS_PER_RUN) {
            let query = db.collection('users')
                .where('isActive', '==', true)
                .limit(BATCH_SIZE);
            if (lastDoc) {
                query = query.startAfter(lastDoc);
            }
            const userBatch = await query.get();
            if (userBatch.empty) {
                break; // No more users
            }
            lastDoc = userBatch.docs[userBatch.docs.length - 1];
            batchCount++;
            console.log(`📦 [Analytics] Processing batch ${batchCount} (${userBatch.docs.length} users)...`);
            // Process users in parallel with concurrency limit
            const { processed, errors } = await processUsersInBatches(userBatch.docs, async (userDoc) => {
                const userId = userDoc.id;
                // Calculate for both modes in parallel
                await Promise.all(['local', 'home'].map(mode => calculateFinancialHealthForUser(db, userId, mode).catch(error => {
                    console.error(`❌ [Analytics] Failed to calculate ${mode} for user ${userId}:`, error);
                    throw error; // Re-throw to count as error
                })));
            }, CONCURRENT_BATCHES);
            totalProcessed += processed;
            totalErrors += errors;
            // If we hit the max or processed fewer than batch size, we're done
            if (totalProcessed >= MAX_USERS_PER_RUN || userBatch.docs.length < BATCH_SIZE) {
                break;
            }
        }
        console.log(`✅ [Analytics] Scheduled calculation complete: ${totalProcessed} processed, ${totalErrors} errors across ${batchCount} batches`);
        return { processed: totalProcessed, errors: totalErrors, batches: batchCount };
    }
    catch (error) {
        console.error('❌ [Analytics] Scheduled calculation failed:', error);
        throw error;
    }
});
/**
 * Internal function to calculate financial health for a user
 */
async function calculateFinancialHealthForUser(db, userId, mode) {
    const expenseQuery = db
        .collection('personalExpenses')
        .where('userId', '==', userId)
        .where('isHomeCountry', '==', mode === 'home')
        .orderBy('date', 'desc')
        .limit(MAX_EXPENSE_DOCS);
    const [expenseSnapshot, budgetsSnapshot, goalsSnapshot] = await Promise.all([
        expenseQuery.get(),
        db.collection('budgets').where('userId', '==', userId).get(),
        db.collection('financialGoals').where('userId', '==', userId).get(),
    ]);
    const timeframeCutoff = Date.now() - DEFAULT_TIMEFRAME_DAYS * 24 * 60 * 60 * 1000;
    const expenses = expenseSnapshot.docs
        .map((doc) => {
        var _a, _b;
        const raw = doc.data();
        const expenseType = raw.type === 'income' ? 'income' : 'expense';
        return {
            amount: Math.abs(toNumber(raw.amount)),
            category: toStringSafe(raw.category),
            type: expenseType,
            date: toDate((_b = (_a = raw.date) !== null && _a !== void 0 ? _a : raw.createdAt) !== null && _b !== void 0 ? _b : new Date()),
        };
    })
        .filter((expense) => expense.date.getTime() >= timeframeCutoff);
    const budgets = budgetsSnapshot.docs
        .map((doc) => {
        const raw = doc.data();
        const category = toStringSafe(raw.category);
        const isHome = typeof raw.isHomeCountry === 'boolean' ? raw.isHomeCountry : category.endsWith(':home');
        const record = {
            category,
            limit: Math.max(0, toNumber(raw.limit)),
            spent: Math.max(0, toNumber(raw.spent)),
        };
        return { record, isHome };
    })
        .filter((entry) => entry.isHome === (mode === 'home'))
        .map((entry) => entry.record);
    const healthScore = buildFinancialHealthScore(expenses, budgets);
    const topCategories = buildTopCategories(expenses, budgets);
    const monthlyComparison = buildMonthlyComparison(expenses);
    const quickStats = buildQuickStats(expenses);
    const result = {
        mode,
        healthScore,
        topCategories,
        monthlyComparison,
        quickStats,
        metadata: {
            expenseCount: expenses.length,
            budgetCount: budgets.length,
            goalCount: goalsSnapshot.size,
            timeframeDays: DEFAULT_TIMEFRAME_DAYS,
            generatedAt: new Date().toISOString(),
            source: 'cloud',
        },
    };
    // Cache the result
    const cacheDoc = db.collection('users').doc(userId).collection('analytics').doc('financialHealth');
    await cacheDoc.set(Object.assign(Object.assign({}, result), { calculatedAt: admin.firestore.FieldValue.serverTimestamp(), cacheKey: `financialHealth_${userId}_${mode}` }));
}
/**
 * Calculate community statistics and cache results
 * Runs every 6 hours
 */
exports.calculateCommunityStats = functions
    .region(REGION)
    .pubsub.schedule('0 */6 * * *')
    .timeZone('UTC')
    .onRun(async (context) => {
    try {
        console.log('🔄 [Analytics] Calculating community statistics...');
        const db = admin.firestore();
        const sevenDaysAgo = admin.firestore.Timestamp.fromMillis(Date.now() - 7 * 24 * 60 * 60 * 1000);
        // Aggregate counts from all community collections
        const [membersSnapshot, postsSnapshot, roomsSnapshot, marketplaceSnapshot] = await Promise.all([
            db.collection('community_members').where('isActive', '==', true).get(),
            db.collection('community_posts').where('isActive', '==', true).get(),
            db.collection('room_listings').where('status', '==', 'active').get(),
            db.collection('marketplace_items').where('status', '==', 'active').get(),
        ]);
        // Calculate active users (last 7 days)
        const activeUsers = membersSnapshot.docs.filter((doc) => {
            const lastActive = doc.data().lastActiveAt;
            return lastActive && lastActive.toMillis() >= sevenDaysAgo.toMillis();
        }).length;
        const stats = {
            totalMembers: membersSnapshot.size,
            totalPosts: postsSnapshot.size,
            totalRooms: roomsSnapshot.size,
            totalMarketplaceItems: marketplaceSnapshot.size,
            activeUsers,
            calculatedAt: admin.firestore.FieldValue.serverTimestamp(),
        };
        // Store in cache
        await db.collection('community').doc('stats').set(stats);
        console.log(`✅ [Analytics] Community stats calculated: ${stats.totalMembers} members, ${stats.activeUsers} active`);
        return stats;
    }
    catch (error) {
        console.error('❌ [Analytics] Failed to calculate community stats:', error);
        throw error;
    }
});
/**
 * Calculate settlement analytics for a user
 * Can be called on-demand or triggered on settlement updates
 */
exports.calculateSettlementAnalytics = functions
    .region(REGION)
    .https.onCall(async (data, context) => {
    var _a;
    const startTime = Date.now();
    const functionName = 'calculateSettlementAnalytics';
    let metrics = {
        executionTimeMs: 0,
        success: false,
        cacheHit: false,
        expenseCount: 0,
        timestamp: new Date(),
    };
    try {
        const userId = typeof (data === null || data === void 0 ? void 0 : data.userId) === 'string' ? data.userId : null;
        if (!userId) {
            throw new functions.https.HttpsError('invalid-argument', 'A valid userId is required.');
        }
        if (!context.auth || context.auth.uid !== userId) {
            throw new functions.https.HttpsError('permission-denied', "Not authorized to access this user's analytics.");
        }
        const db = admin.firestore();
        const settlementsSnapshot = await db
            .collection('settlement_history')
            .where('fromUserId', '==', userId)
            .get();
        let totalSettled = 0;
        let totalOwed = 0;
        let totalReceived = 0;
        settlementsSnapshot.docs.forEach((doc) => {
            const settlement = doc.data();
            const amount = toNumber(settlement.amount, 0);
            if (settlement.status === 'completed') {
                totalSettled += amount;
            }
            if (settlement.fromUserId === userId && settlement.status !== 'completed') {
                totalOwed += amount;
            }
            if (settlement.toUserId === userId && settlement.status === 'completed') {
                totalReceived += amount;
            }
        });
        // Also check settlements where user is the recipient
        const receivedSettlements = await db
            .collection('settlement_history')
            .where('toUserId', '==', userId)
            .get();
        receivedSettlements.docs.forEach((doc) => {
            const settlement = doc.data();
            const amount = toNumber(settlement.amount, 0);
            if (settlement.status === 'completed') {
                totalReceived += amount;
            }
        });
        const analytics = {
            totalSettled,
            totalOwed,
            totalReceived,
            trends: [],
            calculatedAt: admin.firestore.FieldValue.serverTimestamp(),
        };
        // Cache the result
        await db.collection('users').doc(userId).collection('analytics').doc('settlements').set(analytics);
        // Log performance metrics
        metrics.executionTimeMs = Date.now() - startTime;
        metrics.success = true;
        metrics.cacheHit = false; // Settlement analytics doesn't use cache check currently
        metrics.expenseCount = settlementsSnapshot.size;
        logPerformanceMetrics(functionName, metrics).catch(() => { });
        return analytics;
    }
    catch (error) {
        // Log error metrics
        metrics.executionTimeMs = Date.now() - startTime;
        metrics.success = false;
        metrics.errorCode = (error === null || error === void 0 ? void 0 : error.code) || ((_a = error === null || error === void 0 ? void 0 : error.error) === null || _a === void 0 ? void 0 : _a.code) || 'unknown';
        logPerformanceMetrics(functionName, metrics).catch(() => { });
        console.error('❌ [Analytics] Failed to calculate settlement analytics:', error);
        throw new functions.https.HttpsError('internal', 'Failed to calculate settlement analytics');
    }
});
/**
 * Firestore trigger to recalculate settlement analytics when settlement is created/updated
 */
exports.onSettlementUpdate = functions
    .region(REGION)
    .firestore.document('settlement_history/{settlementId}')
    .onWrite(async (change, context) => {
    try {
        const settlement = change.after.data();
        if (!settlement)
            return; // Deletion, skip
        const fromUserId = settlement.fromUserId;
        const toUserId = settlement.toUserId;
        // Recalculate analytics for both users
        if (fromUserId) {
            await calculateSettlementAnalyticsForUser(fromUserId);
        }
        if (toUserId && toUserId !== fromUserId) {
            await calculateSettlementAnalyticsForUser(toUserId);
        }
    }
    catch (error) {
        console.error('❌ [Analytics] Settlement update trigger failed:', error);
    }
});
/**
 * Internal function to calculate settlement analytics for a user
 */
async function calculateSettlementAnalyticsForUser(userId) {
    const db = admin.firestore();
    const settlementsSnapshot = await db
        .collection('settlement_history')
        .where('fromUserId', '==', userId)
        .get();
    let totalSettled = 0;
    let totalOwed = 0;
    let totalReceived = 0;
    settlementsSnapshot.docs.forEach((doc) => {
        const settlement = doc.data();
        const amount = toNumber(settlement.amount, 0);
        if (settlement.status === 'completed') {
            totalSettled += amount;
        }
        if (settlement.status !== 'completed') {
            totalOwed += amount;
        }
    });
    const receivedSettlements = await db
        .collection('settlement_history')
        .where('toUserId', '==', userId)
        .get();
    receivedSettlements.docs.forEach((doc) => {
        const settlement = doc.data();
        const amount = toNumber(settlement.amount, 0);
        if (settlement.status === 'completed') {
            totalReceived += amount;
        }
    });
    const analytics = {
        totalSettled,
        totalOwed,
        totalReceived,
        trends: [],
        calculatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    await db.collection('users').doc(userId).collection('analytics').doc('settlements').set(analytics);
}
// Keep the old function name for backward compatibility
exports.getUserFinancialOverview = exports.calculatePersonalFinancialHealth;
// Backwards compatibility export for legacy clients still referencing the previous name
exports.calculateFinancialHealth = exports.calculatePersonalFinancialHealth;
//# sourceMappingURL=analyticsFunctions.js.map