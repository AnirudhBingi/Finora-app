/**
 * Seed Personal Finance Templates
 * 
 * Creates default personal finance templates for all users.
 * Run this once to populate the templates collection with common expense/income templates.
 */

import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

const db = getFirestore();

export interface PersonalFinanceTemplateData {
  type: 'personal_finance';
  userId: string; // Empty string for default templates
  name: string;
  category: string;
  description?: string;
  amount?: number;
  currency?: string;
  transactionType: 'expense' | 'income';
  isRecurring?: boolean;
  recurringPattern?: string;
  isDefault: boolean;
  usageCount: number;
  createdAt: FirebaseFirestore.Timestamp;
  updatedAt: FirebaseFirestore.Timestamp;
}

const defaultTemplates: Omit<PersonalFinanceTemplateData, 'createdAt' | 'updatedAt'>[] = [
  // Expense Templates
  {
    type: 'personal_finance',
    userId: '',
    name: 'Grocery Shopping',
    category: 'groceries',
    description: 'Weekly grocery shopping',
    transactionType: 'expense',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Gas / Fuel',
    category: 'transportation',
    description: 'Vehicle fuel expense',
    transactionType: 'expense',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Coffee',
    category: 'food',
    description: 'Daily coffee expense',
    transactionType: 'expense',
    isRecurring: true,
    recurringPattern: 'daily_1',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Lunch',
    category: 'food',
    description: 'Lunch expense',
    transactionType: 'expense',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Utilities',
    category: 'utilities',
    description: 'Monthly utilities (electric, water, internet)',
    transactionType: 'expense',
    isRecurring: true,
    recurringPattern: 'monthly_1',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Rent',
    category: 'rent',
    description: 'Monthly rent payment',
    transactionType: 'expense',
    isRecurring: true,
    recurringPattern: 'monthly_1',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Netflix Subscription',
    category: 'subscriptions',
    description: 'Monthly Netflix subscription',
    transactionType: 'expense',
    isRecurring: true,
    recurringPattern: 'monthly_1',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Spotify Premium',
    category: 'subscriptions',
    description: 'Monthly Spotify subscription',
    transactionType: 'expense',
    isRecurring: true,
    recurringPattern: 'monthly_1',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Gym Membership',
    category: 'fitness',
    description: 'Monthly gym membership',
    transactionType: 'expense',
    isRecurring: true,
    recurringPattern: 'monthly_1',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Phone Bill',
    category: 'utilities',
    description: 'Monthly phone bill',
    transactionType: 'expense',
    isRecurring: true,
    recurringPattern: 'monthly_1',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Internet Bill',
    category: 'utilities',
    description: 'Monthly internet bill',
    transactionType: 'expense',
    isRecurring: true,
    recurringPattern: 'monthly_1',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Amazon Prime',
    category: 'subscriptions',
    description: 'Annual Amazon Prime membership',
    transactionType: 'expense',
    isRecurring: true,
    recurringPattern: 'yearly_1',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Public Transportation',
    category: 'transportation',
    description: 'Daily commute expense',
    transactionType: 'expense',
    isRecurring: true,
    recurringPattern: 'daily_1',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Haircut',
    category: 'personal_care',
    description: 'Haircut expense',
    transactionType: 'expense',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Medication',
    category: 'healthcare',
    description: 'Prescription medication',
    transactionType: 'expense',
    isDefault: true,
    usageCount: 0,
  },
  
  // Income Templates
  {
    type: 'personal_finance',
    userId: '',
    name: 'Monthly Salary',
    category: 'salary',
    description: 'Monthly salary payment',
    transactionType: 'income',
    isRecurring: true,
    recurringPattern: 'monthly_1',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Freelance Project',
    category: 'freelance',
    description: 'Freelance project payment',
    transactionType: 'income',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Part-Time Job',
    category: 'part_time',
    description: 'Part-time job income',
    transactionType: 'income',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Bonus',
    category: 'bonus',
    description: 'Work bonus',
    transactionType: 'income',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Refund',
    category: 'refund',
    description: 'Purchase refund',
    transactionType: 'income',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Side Hustle',
    category: 'side_hustle',
    description: 'Side hustle income',
    transactionType: 'income',
    isDefault: true,
    usageCount: 0,
  },
  {
    type: 'personal_finance',
    userId: '',
    name: 'Investment Returns',
    category: 'investment',
    description: 'Investment dividend or return',
    transactionType: 'income',
    isDefault: true,
    usageCount: 0,
  },
];

/**
 * Seed default personal finance templates
 */
export async function seedPersonalFinanceTemplates(): Promise<void> {
  const templatesRef = db.collection('templates');
  const now = Timestamp.now();

  console.log('🌱 Seeding personal finance templates...');

  for (const template of defaultTemplates) {
    // Check if template already exists
    const existing = await templatesRef
      .where('name', '==', template.name)
      .where('isDefault', '==', true)
      .where('type', '==', 'personal_finance')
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

    console.log(`✅ Created template: "${template.name}" (${template.transactionType})`);
  }

  console.log('✨ Personal finance templates seeding complete!');
}

/**
 * Cloud Function to seed personal finance templates
 * Call this function once to populate default templates
 */
export const seedPersonalFinanceTemplatesFunction = functions.https.onCall(async (data, context) => {
  // Only allow authenticated users
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated to seed templates'
    );
  }

  try {
    await seedPersonalFinanceTemplates();
    return { success: true, message: 'Personal finance templates seeded successfully' };
  } catch (error: any) {
    console.error('Error seeding personal finance templates:', error);
    throw new functions.https.HttpsError(
      'internal',
      'Failed to seed templates',
      error
    );
  }
});

// Run if called directly (for local testing)
if (require.main === module) {
  seedPersonalFinanceTemplates()
    .then(() => {
      console.log('Done!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Error seeding templates:', error);
      process.exit(1);
    });
}

