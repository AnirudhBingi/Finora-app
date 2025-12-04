import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  writeBatch,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getFirestore } from '../../lib/firebase';
import { sanitizeForFirestore } from '../../utils/firestoreSanitizer';
import {
  getSafeCreatedAt,
  getSafeUpdatedAt,
} from '../../utils/timestampUtils';

const db = getFirestore();
type BudgetRecord = Record<string, any>;
type GoalRecord = Record<string, any>;

function normalizeTimestamp(value: any): any {
  if (!value) {
    return value;
  }
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === 'object' && typeof value.toDate === 'function') {
    return value.toDate();
  }
  return value;
}

function normalizeRecord<T extends Record<string, any>>(
  record: T,
  timestampKeys: string[]
): T {
  const normalized = { ...record };
  timestampKeys.forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(normalized, key)) {
      (normalized as any)[key] = normalizeTimestamp((normalized as any)[key]);
    }
  });
  return normalized;
}

export function normalizeBudgetRecord(record: BudgetRecord) {
  return normalizeRecord(record, ['createdAt', 'updatedAt', 'startDate', 'endDate']);
}

export function normalizeGoalRecord(record: GoalRecord) {
  return normalizeRecord(record, ['createdAt', 'updatedAt', 'targetDate', 'completedAt']);
}

// Budgets
export async function createBudget(budget: BudgetRecord): Promise<string> {
  const docRef = await addDoc(collection(db, 'budgets'), sanitizeForFirestore({
    ...budget,
    createdAt: getSafeCreatedAt(),
    updatedAt: getSafeUpdatedAt(),
  }));
  return docRef.id;
}

export async function updateBudget(
  budgetId: string,
  updates: Partial<BudgetRecord>
): Promise<void> {
  const budgetRef = doc(db, 'budgets', budgetId);
  await updateDoc(budgetRef, {
    ...sanitizeForFirestore(updates),
    updatedAt: getSafeUpdatedAt(),
  });
}

export async function deleteBudget(budgetId: string): Promise<void> {
  const budgetRef = doc(db, 'budgets', budgetId);
  await deleteDoc(budgetRef);
}

export async function clearBudgetsForUser(userId: string): Promise<void> {
  const budgetsRef = collection(db, 'budgets');
  const q = query(budgetsRef, where('userId', '==', userId));
  const snapshot = await getDocs(q);
  const batch = writeBatch(db);
  snapshot.docs.forEach((docSnapshot) => batch.delete(docSnapshot.ref));
  await batch.commit();
}

export async function getBudgetsByUser(userId: string): Promise<any[]> {
  const budgetsRef = collection(db, 'budgets');
  const q = query(
    budgetsRef,
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((docSnapshot) =>
    normalizeBudgetRecord({
      id: docSnapshot.id,
      ...docSnapshot.data(),
    })
  );
}

export function onBudgetsChange(
  userId: string,
  callback: (budgets: any[]) => void,
  onError?: (error: unknown) => void
): () => void {
  try {
    const budgetsRef = collection(db, 'budgets');
    const q = query(
      budgetsRef,
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );

    return onSnapshot(
      q,
      (snapshot) => {
        const budgets = snapshot.docs.map((docSnapshot) =>
          normalizeBudgetRecord({
            id: docSnapshot.id,
            ...docSnapshot.data(),
          })
        );
        callback(budgets);
      },
      (error) => {
        console.error('❌ [FinanceDataService] Budgets listener error:', error);
        onError?.(error);
      }
    );
  } catch (error) {
    console.error('❌ [FinanceDataService] Failed to set up budgets listener:', error);
    onError?.(error);
    return () => {};
  }
}

// Financial goals
export async function createFinancialGoal(goal: GoalRecord): Promise<string> {
  const docRef = await addDoc(collection(db, 'financialGoals'), sanitizeForFirestore({
    ...goal,
    createdAt: getSafeCreatedAt(),
    updatedAt: getSafeUpdatedAt(),
  }));
  return docRef.id;
}

export async function updateFinancialGoal(
  goalId: string,
  updates: Partial<GoalRecord>
): Promise<void> {
  const goalRef = doc(db, 'financialGoals', goalId);
  await updateDoc(goalRef, {
    ...sanitizeForFirestore(updates),
    updatedAt: getSafeUpdatedAt(),
  });
}

export async function deleteFinancialGoal(goalId: string): Promise<void> {
  const goalRef = doc(db, 'financialGoals', goalId);
  await deleteDoc(goalRef);
}

export async function clearFinancialGoalsForUser(userId: string): Promise<void> {
  const goalsRef = collection(db, 'financialGoals');
  const q = query(goalsRef, where('userId', '==', userId));
  const snapshot = await getDocs(q);
  const batch = writeBatch(db);
  snapshot.docs.forEach((docSnapshot) => batch.delete(docSnapshot.ref));
  await batch.commit();
}

export async function getFinancialGoalsByUser(userId: string): Promise<any[]> {
  const goalsRef = collection(db, 'financialGoals');
  const q = query(
    goalsRef,
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((docSnapshot) =>
    normalizeGoalRecord({
      id: docSnapshot.id,
      ...docSnapshot.data(),
    })
  );
}

export function onFinancialGoalsChange(
  userId: string,
  callback: (goals: any[]) => void,
  onError?: (error: unknown) => void
): () => void {
  try {
    const goalsRef = collection(db, 'financialGoals');
    const q = query(
      goalsRef,
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );

    return onSnapshot(
      q,
      (snapshot) => {
        const goals = snapshot.docs.map((docSnapshot) =>
          normalizeGoalRecord({
            id: docSnapshot.id,
            ...docSnapshot.data(),
          })
        );
        callback(goals);
      },
      (error) => {
        console.error('❌ [FinanceDataService] Financial goals listener error:', error);
        onError?.(error);
      }
    );
  } catch (error) {
    console.error('❌ [FinanceDataService] Failed to set up financial goals listener:', error);
    onError?.(error);
    return () => {};
  }
}

