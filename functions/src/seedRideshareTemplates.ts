/**
 * Cloud Function: Seed Default Rideshare Templates
 * 
 * Creates pre-made ride templates for common routes and ride types
 */

import { onRequest } from 'firebase-functions/v2/https';
import { getFirestore } from 'firebase-admin/firestore';

const db = getFirestore();

export const seedRideshareTemplatesFunction = onRequest(async (req, res) => {
  try {
    // Default ride templates - common routes and scenarios
    const defaultTemplates = [
      // Commute Routes
      {
        type: 'rideshare',
        userId: '', // Empty for default templates
        name: 'Home to Work',
        description: 'Daily commute to work',
        fromLocation: 'Home',
        toLocation: 'Work',
        rate: 15.0,
        rateType: 'fixed' as const,
        isDefault: true,
        category: 'commute',
        usageCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        type: 'rideshare',
        userId: '',
        name: 'Work to Home',
        description: 'Return commute from work',
        fromLocation: 'Work',
        toLocation: 'Home',
        rate: 15.0,
        rateType: 'fixed' as const,
        isDefault: true,
        category: 'commute',
        usageCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        type: 'rideshare',
        userId: '',
        name: 'Campus Commute',
        description: 'Daily commute to campus',
        fromLocation: 'Home',
        toLocation: 'Campus',
        rate: 0.50,
        rateType: 'per_mile' as const,
        isDefault: true,
        category: 'commute',
        usageCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      
      // Airport Routes
      {
        type: 'rideshare',
        userId: '',
        name: 'Airport Pickup',
        description: 'Pickup from airport',
        fromLocation: 'Airport',
        toLocation: 'Home',
        rate: 0.60,
        rateType: 'per_mile' as const,
        isDefault: true,
        category: 'airport',
        usageCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        type: 'rideshare',
        userId: '',
        name: 'Airport Drop-off',
        description: 'Drop-off at airport',
        fromLocation: 'Home',
        toLocation: 'Airport',
        rate: 0.60,
        rateType: 'per_mile' as const,
        isDefault: true,
        category: 'airport',
        usageCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      
      // Shopping/Errands
      {
        type: 'rideshare',
        userId: '',
        name: 'Grocery Run',
        description: 'Trip to grocery store',
        fromLocation: 'Home',
        toLocation: 'Grocery Store',
        rate: 8.0,
        rateType: 'fixed' as const,
        isDefault: true,
        category: 'errands',
        usageCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        type: 'rideshare',
        userId: '',
        name: 'Mall/Shopping',
        description: 'Shopping trip to mall',
        fromLocation: 'Home',
        toLocation: 'Shopping Mall',
        rate: 0.55,
        rateType: 'per_mile' as const,
        isDefault: true,
        category: 'errands',
        usageCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      
      // Medical
      {
        type: 'rideshare',
        userId: '',
        name: 'Doctor Visit',
        description: 'Trip to doctor\'s office',
        fromLocation: 'Home',
        toLocation: 'Medical Center',
        rate: 0.50,
        rateType: 'per_mile' as const,
        isDefault: true,
        category: 'medical',
        usageCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      
      // Entertainment
      {
        type: 'rideshare',
        userId: '',
        name: 'Movie Theater',
        description: 'Trip to movie theater',
        fromLocation: 'Home',
        toLocation: 'Movie Theater',
        rate: 10.0,
        rateType: 'fixed' as const,
        isDefault: true,
        category: 'entertainment',
        usageCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        type: 'rideshare',
        userId: '',
        name: 'Restaurant/Dining',
        description: 'Trip to restaurant',
        fromLocation: 'Home',
        toLocation: 'Restaurant',
        rate: 0.50,
        rateType: 'per_mile' as const,
        isDefault: true,
        category: 'entertainment',
        usageCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      
      // Weekend/Trips
      {
        type: 'rideshare',
        userId: '',
        name: 'Weekend Road Trip',
        description: 'Long distance weekend trip',
        fromLocation: 'Home',
        toLocation: 'Destination',
        rate: 0.60,
        rateType: 'per_mile' as const,
        isDefault: true,
        category: 'trip',
        usageCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        type: 'rideshare',
        userId: '',
        name: 'Beach Trip',
        description: 'Trip to beach',
        fromLocation: 'Home',
        toLocation: 'Beach',
        rate: 0.55,
        rateType: 'per_mile' as const,
        isDefault: true,
        category: 'trip',
        usageCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      
      // Gym/Fitness
      {
        type: 'rideshare',
        userId: '',
        name: 'Gym/Fitness Center',
        description: 'Trip to gym',
        fromLocation: 'Home',
        toLocation: 'Gym',
        rate: 5.0,
        rateType: 'fixed' as const,
        isDefault: true,
        category: 'fitness',
        usageCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      
      // University/Events
      {
        type: 'rideshare',
        userId: '',
        name: 'University Event',
        description: 'Trip to university event',
        fromLocation: 'Home',
        toLocation: 'University',
        rate: 0.45,
        rateType: 'per_mile' as const,
        isDefault: true,
        category: 'education',
        usageCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    const templatesCollection = db.collection('templates');
    
    // Check if templates already exist
    const existingTemplates = await templatesCollection.where('isDefault', '==', true).get();
    
    if (existingTemplates.size > 0) {
      res.status(200).json({
        success: false,
        message: 'Default templates already exist',
        count: existingTemplates.size,
      });
      return;
    }

    // Add all templates
    const batch = db.batch();
    defaultTemplates.forEach((template) => {
      const docRef = templatesCollection.doc();
      batch.set(docRef, template);
    });

    await batch.commit();

    res.status(200).json({
      success: true,
      message: `Created ${defaultTemplates.length} default ride templates`,
      count: defaultTemplates.length,
    });
  } catch (error) {
    console.error('Error seeding ride templates:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

