/**
 * Seed Chore Templates
 * 
 * Cloud Function to populate Firestore with pre-made chore templates.
 * These templates are marked as isDefault: true for community use.
 */

import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

const db = admin.firestore();

export const seedChoreTemplatesFunction = functions.https.onCall(async (data, context) => {
  // Only allow authenticated users
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  try {
    const templates = [
      {
        name: 'Weekly Grocery Shopping',
        category: 'shopping',
        description: 'Weekly grocery shopping trip',
        points: 20,
        isRecurring: true,
        recurringPattern: 'weekly',
        estimatedDuration: 60,
        isDefault: true,
      },
      {
        name: 'Monthly Deep Clean',
        category: 'cleaning',
        description: 'Deep cleaning of entire house/apartment',
        points: 50,
        isRecurring: true,
        recurringPattern: 'monthly',
        estimatedDuration: 180,
        isDefault: true,
      },
      {
        name: 'Daily Dishes',
        category: 'cleaning',
        description: 'Wash dishes after meals',
        points: 5,
        isRecurring: true,
        recurringPattern: 'daily',
        estimatedDuration: 15,
        isDefault: true,
      },
      {
        name: 'Weekly Laundry',
        category: 'cleaning',
        description: 'Wash, dry, and fold laundry',
        points: 15,
        isRecurring: true,
        recurringPattern: 'weekly',
        estimatedDuration: 90,
        isDefault: true,
      },
      {
        name: 'Monthly Bill Payment',
        category: 'finance',
        description: 'Pay monthly bills and utilities',
        points: 10,
        isRecurring: true,
        recurringPattern: 'monthly',
        estimatedDuration: 30,
        isDefault: true,
      },
      {
        name: 'Daily Trash',
        category: 'cleaning',
        description: 'Take out trash and recycling',
        points: 5,
        isRecurring: true,
        recurringPattern: 'daily',
        estimatedDuration: 5,
        isDefault: true,
      },
      {
        name: 'Weekly Bathroom Clean',
        category: 'cleaning',
        description: 'Clean bathroom thoroughly',
        points: 15,
        isRecurring: true,
        recurringPattern: 'weekly',
        estimatedDuration: 45,
        isDefault: true,
      },
      {
        name: 'Monthly Car Maintenance',
        category: 'maintenance',
        description: 'Car wash, oil check, tire pressure',
        points: 25,
        isRecurring: true,
        recurringPattern: 'monthly',
        estimatedDuration: 60,
        isDefault: true,
      },
      {
        name: 'Daily Pet Care',
        category: 'pets',
        description: 'Feed pets, clean litter box, walk dog',
        points: 10,
        isRecurring: true,
        recurringPattern: 'daily',
        estimatedDuration: 30,
        isDefault: true,
      },
      {
        name: 'Weekly Yard Work',
        category: 'outdoor',
        description: 'Mow lawn, trim hedges, water plants',
        points: 30,
        isRecurring: true,
        recurringPattern: 'weekly',
        estimatedDuration: 120,
        isDefault: true,
      },
      {
        name: 'Weekly Vacuum',
        category: 'cleaning',
        description: 'Vacuum all carpets and rugs',
        points: 10,
        isRecurring: true,
        recurringPattern: 'weekly',
        estimatedDuration: 30,
        isDefault: true,
      },
      {
        name: 'Monthly Fridge Clean',
        category: 'cleaning',
        description: 'Clean out and organize refrigerator',
        points: 15,
        isRecurring: true,
        recurringPattern: 'monthly',
        estimatedDuration: 45,
        isDefault: true,
      },
      {
        name: 'Weekly Meal Prep',
        category: 'cooking',
        description: 'Prepare meals for the week',
        points: 25,
        isRecurring: true,
        recurringPattern: 'weekly',
        estimatedDuration: 120,
        isDefault: true,
      },
      {
        name: 'Monthly Closet Organization',
        category: 'organization',
        description: 'Organize and declutter closet',
        points: 20,
        isRecurring: true,
        recurringPattern: 'monthly',
        estimatedDuration: 90,
        isDefault: true,
      },
      {
        name: 'Daily Bed Making',
        category: 'cleaning',
        description: 'Make bed in the morning',
        points: 3,
        isRecurring: true,
        recurringPattern: 'daily',
        estimatedDuration: 5,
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
        type: 'chore',
        createdAt: now,
        updatedAt: now,
        usageCount: 0,
      });
    }

    await batch.commit();

    return {
      success: true,
      count: templates.length,
      message: `Successfully seeded ${templates.length} chore templates`,
    };
  } catch (error: any) {
    console.error('Error seeding chore templates:', error);
    throw new functions.https.HttpsError(
      'internal',
      'Failed to seed templates',
      error.message
    );
  }
});

