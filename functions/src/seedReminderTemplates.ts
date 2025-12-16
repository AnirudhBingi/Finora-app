/**
 * Seed Reminder Templates
 * 
 * Cloud Function to populate Firestore with pre-made reminder templates.
 * These templates are marked as isDefault: true for community use.
 */

import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

const db = admin.firestore();

export const seedReminderTemplatesFunction = functions.https.onCall(async (data, context) => {
  // Only allow authenticated users
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  try {
    const templates = [
      {
        name: 'Monthly Rent',
        reminderType: 'bill',
        description: 'Monthly rent payment reminder',
        amount: 0, // User will set their own amount
        currency: 'USD',
        frequency: 'monthly',
        reminderDays: [7, 3, 1],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Weekly Groceries',
        reminderType: 'bill',
        description: 'Weekly grocery shopping reminder',
        amount: 0,
        currency: 'USD',
        frequency: 'weekly',
        reminderDays: [1],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Monthly Utilities',
        reminderType: 'bill',
        description: 'Electricity, water, gas, internet bills',
        amount: 0,
        currency: 'USD',
        frequency: 'monthly',
        reminderDays: [7, 3, 1],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Quarterly Insurance',
        reminderType: 'insurance',
        description: 'Car, health, or home insurance payment',
        amount: 0,
        currency: 'USD',
        frequency: 'quarterly',
        reminderDays: [14, 7, 3],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Annual Subscription',
        reminderType: 'subscription',
        description: 'Yearly subscription renewal (Netflix, Spotify, etc.)',
        amount: 0,
        currency: 'USD',
        frequency: 'yearly',
        reminderDays: [30, 14, 7],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Monthly Phone Bill',
        reminderType: 'bill',
        description: 'Mobile phone service payment',
        amount: 0,
        currency: 'USD',
        frequency: 'monthly',
        reminderDays: [7, 3, 1],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Bi-weekly Paycheck',
        reminderType: 'savings',
        description: 'Reminder to save portion of paycheck',
        amount: 0,
        currency: 'USD',
        frequency: 'biweekly',
        reminderDays: [1],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Monthly Credit Card',
        reminderType: 'bill',
        description: 'Credit card payment due date',
        amount: 0,
        currency: 'USD',
        frequency: 'monthly',
        reminderDays: [7, 3, 1],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Monthly Car Loan',
        reminderType: 'emi',
        description: 'Car loan EMI payment',
        amount: 0,
        currency: 'USD',
        frequency: 'monthly',
        reminderDays: [7, 3, 1],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Monthly Student Loan',
        reminderType: 'loan',
        description: 'Student loan payment reminder',
        amount: 0,
        currency: 'USD',
        frequency: 'monthly',
        reminderDays: [7, 3, 1],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Monthly Gym Membership',
        reminderType: 'subscription',
        description: 'Gym or fitness membership payment',
        amount: 0,
        currency: 'USD',
        frequency: 'monthly',
        reminderDays: [7, 3, 1],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Monthly Internet Bill',
        reminderType: 'bill',
        description: 'Internet service provider payment',
        amount: 0,
        currency: 'USD',
        frequency: 'monthly',
        reminderDays: [7, 3, 1],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Quarterly Property Tax',
        reminderType: 'bill',
        description: 'Property tax payment reminder',
        amount: 0,
        currency: 'USD',
        frequency: 'quarterly',
        reminderDays: [30, 14, 7],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Monthly Savings Goal',
        reminderType: 'savings',
        description: 'Monthly savings contribution reminder',
        amount: 0,
        currency: 'USD',
        frequency: 'monthly',
        reminderDays: [3, 1],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Annual Car Registration',
        reminderType: 'bill',
        description: 'Annual vehicle registration renewal',
        amount: 0,
        currency: 'USD',
        frequency: 'yearly',
        reminderDays: [60, 30, 14],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Monthly Mortgage',
        reminderType: 'emi',
        description: 'Monthly mortgage payment',
        amount: 0,
        currency: 'USD',
        frequency: 'monthly',
        reminderDays: [7, 3, 1],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Monthly Streaming Services',
        reminderType: 'subscription',
        description: 'Netflix, Hulu, Disney+, etc.',
        amount: 0,
        currency: 'USD',
        frequency: 'monthly',
        reminderDays: [3, 1],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Monthly Car Insurance',
        reminderType: 'insurance',
        description: 'Monthly car insurance premium',
        amount: 0,
        currency: 'USD',
        frequency: 'monthly',
        reminderDays: [7, 3, 1],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Semi-annual Health Insurance',
        reminderType: 'insurance',
        description: 'Health insurance premium payment',
        amount: 0,
        currency: 'USD',
        frequency: 'half_yearly',
        reminderDays: [30, 14, 7],
        autopayEnabled: false,
        isDefault: true,
      },
      {
        name: 'Monthly Investment Contribution',
        reminderType: 'savings',
        description: 'Reminder to contribute to investment account',
        amount: 0,
        currency: 'USD',
        frequency: 'monthly',
        reminderDays: [3, 1],
        autopayEnabled: false,
        isDefault: true,
      },
    ];

    const batch = db.batch();
    const now = admin.firestore.Timestamp.fromDate(new Date());

    for (const template of templates) {
      const templateRef = db.collection('templates').doc();
      batch.set(templateRef, {
        ...template,
        userId: 'system', // System templates
        type: 'reminder',
        createdAt: now,
        updatedAt: now,
        usageCount: 0,
      });
    }

    await batch.commit();

    return {
      success: true,
      count: templates.length,
      message: `Successfully seeded ${templates.length} reminder templates`,
    };
  } catch (error: any) {
    console.error('Error seeding reminder templates:', error);
    throw new functions.https.HttpsError(
      'internal',
      'Failed to seed templates',
      error.message
    );
  }
});

