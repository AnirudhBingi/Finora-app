/**
 * Seed Expense Templates
 * 
 * Creates default expense templates for all users.
 * Run this once to populate the templates collection with common templates.
 */

import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

const db = getFirestore();

export interface ExpenseTemplateData {
  type: 'expense';
  userId: string; // Empty string for default templates
  name: string;
  category: string;
  description?: string;
  participants: string[];
  splitMethod: 'equal' | 'percentage' | 'custom';
  amount?: number;
  currency?: string;
  isDefault: boolean;
  usageCount: number;
  createdAt: FirebaseFirestore.Timestamp;
  updatedAt: FirebaseFirestore.Timestamp;
}

const defaultTemplates: Omit<ExpenseTemplateData, 'createdAt' | 'updatedAt'>[] = [
  {
    type: 'expense',
    userId: '', // Empty for default templates
    name: 'Dinner with Friends',
    category: 'food',
    description: 'Split dinner bill equally',
    participants: [],
    splitMethod: 'equal',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'expense',
    userId: '',
    name: 'Uber/Lyft Ride',
    category: 'transportation',
    description: 'Split ride cost',
    participants: [],
    splitMethod: 'equal',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'expense',
    userId: '',
    name: 'Grocery Shopping',
    category: 'groceries',
    description: 'Split grocery bill',
    participants: [],
    splitMethod: 'equal',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'expense',
    userId: '',
    name: 'Rent Split',
    category: 'rent',
    description: 'Monthly rent payment',
    participants: [],
    splitMethod: 'equal',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'expense',
    userId: '',
    name: 'Utilities Split',
    category: 'utilities',
    description: 'Monthly utilities (electric, water, internet)',
    participants: [],
    splitMethod: 'equal',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'expense',
    userId: '',
    name: 'Restaurant Bill',
    category: 'food',
    description: 'Split restaurant bill',
    participants: [],
    splitMethod: 'equal',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'expense',
    userId: '',
    name: 'Coffee Run',
    category: 'food',
    description: 'Morning coffee',
    participants: [],
    splitMethod: 'equal',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'expense',
    userId: '',
    name: 'Gas Money',
    category: 'transportation',
    description: 'Split gas costs',
    participants: [],
    splitMethod: 'equal',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'expense',
    userId: '',
    name: 'Concert Tickets',
    category: 'entertainment',
    description: 'Split concert ticket costs',
    participants: [],
    splitMethod: 'equal',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'expense',
    userId: '',
    name: 'Vacation Expenses',
    category: 'other',
    description: 'Split vacation costs',
    participants: [],
    splitMethod: 'equal',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'expense',
    userId: '',
    name: 'Movie Tickets',
    category: 'entertainment',
    description: 'Split movie ticket costs',
    participants: [],
    splitMethod: 'equal',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'expense',
    userId: '',
    name: 'Bar Tab',
    category: 'food',
    description: 'Split bar bill',
    participants: [],
    splitMethod: 'equal',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'expense',
    userId: '',
    name: 'Pizza Order',
    category: 'food',
    description: 'Split pizza order',
    participants: [],
    splitMethod: 'equal',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'expense',
    userId: '',
    name: 'Group Gift',
    category: 'shopping',
    description: 'Split group gift cost',
    participants: [],
    splitMethod: 'equal',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'expense',
    userId: '',
    name: 'Weekend Trip',
    category: 'other',
    description: 'Split weekend trip expenses',
    participants: [],
    splitMethod: 'equal',
    isDefault: true,
    usageCount: 0,
  },
];

/**
 * Seed default expense templates
 */
export async function seedExpenseTemplates(): Promise<void> {
  const templatesRef = db.collection('templates');
  const now = Timestamp.now();

  console.log('🌱 Seeding expense templates...');

  for (const template of defaultTemplates) {
    // Check if template already exists
    const existing = await templatesRef
      .where('name', '==', template.name)
      .where('isDefault', '==', true)
      .where('type', '==', 'expense')
      .limit(1)
      .get();

    if (!existing.empty) {
      console.log(`⏭️  Template "${template.name}" already exists, skipping...`);
      continue;
    }

    // Create template
    await templatesRef.add({
      ...template,
      createdAt: now,
      updatedAt: now,
    });

    console.log(`✅ Created template: "${template.name}"`);
  }

  console.log('✨ Expense templates seeding complete!');
}

/**
 * Cloud Function to seed expense templates
 * Call this function once to populate default templates
 */
export const seedExpenseTemplatesFunction = functions.https.onCall(async (data, context) => {
  // Only allow admins or authenticated users
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated to seed templates'
    );
  }

  try {
    await seedExpenseTemplates();
    return { success: true, message: 'Templates seeded successfully' };
  } catch (error: any) {
    console.error('Error seeding templates:', error);
    throw new functions.https.HttpsError(
      'internal',
      'Failed to seed templates',
      error
    );
  }
});

// Run if called directly (for local testing)
if (require.main === module) {
  seedExpenseTemplates()
    .then(() => {
      console.log('Done!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Error seeding templates:', error);
      process.exit(1);
    });
}

