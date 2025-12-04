/**
 * ✅ CONVERTED: From services/billchopTemplateService.ts
 * Billchop template management hook
 */

import { useState, useEffect, useCallback } from 'react';
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  getDocs,
  onSnapshot,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { getFirestore } from '../lib/firebase';
import { ExpenseCategory } from '../types';

const db = getFirestore();

export interface BillchopTemplate {
  id: string;
  userId: string;
  name: string;
  description?: string;
  splitMethod: 'equal' | 'percentage' | 'custom' | 'item-based';
  participants: string[];
  participantNames: string[];
  amounts?: Record<string, number>;
  percentages?: Record<string, number>;
  category: ExpenseCategory;
  frequency: 'once' | 'recurring';
  groupId?: string;
  groupName?: string;
  usageCount: number;
  lastUsed: Date;
  createdAt: Date;
  isDefault: boolean;
}

export function useBillchopTemplates(userId: string) {
  const [templates, setTemplates] = useState<BillchopTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  // Load templates
  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    const templatesRef = collection(db, 'splitTemplates');
    const q = query(
      templatesRef,
      where('userId', '==', userId),
      orderBy('lastUsed', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const templateList: BillchopTemplate[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        templateList.push({
          id: doc.id,
          ...data,
          lastUsed: data.lastUsed?.toDate() || new Date(),
          createdAt: data.createdAt?.toDate() || new Date(),
        } as BillchopTemplate);
      });
      setTemplates(templateList);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [userId]);

  // Create template
  const createTemplate = useCallback(async (
    templateData: Omit<BillchopTemplate, 'id' | 'userId' | 'usageCount' | 'lastUsed' | 'createdAt'>
  ): Promise<string | null> => {
    try {
      if (!userId || !templateData.name) {
        return null;
      }

      const template: Omit<BillchopTemplate, 'id'> = {
        ...templateData,
        userId,
        usageCount: 0,
        lastUsed: new Date(),
        createdAt: new Date(),
      };

      const docRef = await addDoc(collection(db, 'splitTemplates'), {
        ...template,
        createdAt: serverTimestamp(),
        lastUsed: serverTimestamp(),
      });

      return docRef.id;
    } catch (error) {
      console.error('Failed to create template:', error);
      return null;
    }
  }, [userId]);

  // Update template
  const updateTemplate = useCallback(async (
    templateId: string,
    updates: Partial<BillchopTemplate>
  ) => {
    try {
      const templateRef = doc(db, 'splitTemplates', templateId);
      await updateDoc(templateRef, {
        ...updates,
        lastUsed: serverTimestamp(),
      });
    } catch (error) {
      console.error('Failed to update template:', error);
    }
  }, []);

  // Delete template
  const deleteTemplate = useCallback(async (templateId: string) => {
    try {
      const templateRef = doc(db, 'splitTemplates', templateId);
      await deleteDoc(templateRef);
    } catch (error) {
      console.error('Failed to delete template:', error);
    }
  }, []);

  // Increment usage
  const incrementUsage = useCallback(async (templateId: string) => {
    try {
      const template = templates.find(t => t.id === templateId);
      if (!template) return;

      const templateRef = doc(db, 'splitTemplates', templateId);
      await updateDoc(templateRef, {
        usageCount: template.usageCount + 1,
        lastUsed: serverTimestamp(),
      });
    } catch (error) {
      console.error('Failed to increment template usage:', error);
    }
  }, [templates]);

  return {
    templates,
    loading,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    incrementUsage,
    mostUsed: templates.sort((a, b) => b.usageCount - a.usageCount).slice(0, 5),
    recent: templates.sort((a, b) => b.lastUsed.getTime() - a.lastUsed.getTime()).slice(0, 5),
  };
}

