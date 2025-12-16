import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  DocumentData,
  getDocs,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  QueryConstraint,
  QueryDocumentSnapshot,
  limit,
  startAfter,
} from 'firebase/firestore';
import type { PersonalExpense, Budget, FinancialGoal } from '../../types/expense';

const db = getFirestore();

const expensesCollection = collection(db, 'personalExpenses');
const budgetsCollection = collection(db, 'budgets');
const goalsCollection = collection(db, 'financialGoals');

const toDate = (value: unknown, fallback = new Date()): Date => {
  if (!value) return fallback;
  if (value instanceof Date) return value;
  if (value instanceof Timestamp) return value.toDate();
  if (typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  const parsed = new Date(value as string);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
};

const toNumber = (value: unknown, fallback = 0): number => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
  };

const mapPersonalExpense = (docSnap: DocumentData): PersonalExpense => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    title: data.title ?? 'Untitled',
    amount: toNumber(data.amount),
    currency: data.currency ?? 'USD',
    category: data.category ?? 'other',
    type: data.type === 'income' ? 'income' : 'expense',
    date: toDate(data.date),
    description: data.description ?? undefined,
    isHomeCountry: Boolean(data.isHomeCountry),
    userId: data.userId ?? '',
    createdAt: toDate(data.createdAt),
    updatedAt: data.updatedAt ? toDate(data.updatedAt) : undefined,
    lastModifiedAt: data.lastModifiedAt ? toDate(data.lastModifiedAt) : undefined,
    lockedExchangeRate: typeof data.lockedExchangeRate === 'number' ? data.lockedExchangeRate : undefined,
    isRecurring: Boolean(data.isRecurring),
    recurringPattern: data.recurringPattern
      ? {
          ...data.recurringPattern,
          endDate: data.recurringPattern.endDate ? toDate(data.recurringPattern.endDate) : undefined,
          nextDueDate: data.recurringPattern.nextDueDate ? toDate(data.recurringPattern.nextDueDate) : undefined,
        }
      : undefined,
    recurringParentId: data.recurringParentId ?? undefined,
    metadata: data.metadata ?? undefined,
  };
};

const mapBudget = (docSnap: DocumentData): Budget => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    category: data.category ?? 'general',
    limit: Number(data.limit ?? 0),
    spent: Number(data.spent ?? 0),
    currency: data.currency ?? 'USD',
    period: ['daily', 'weekly', 'monthly'].includes(data.period) ? data.period : 'monthly',
    isHomeCountry: Boolean(data.isHomeCountry),
    userId: data.userId ?? '',
    createdAt: toDate(data.createdAt),
    alertThreshold: Number(data.alertThreshold ?? 80),
    isActive: data.isActive ?? true,
  };
};

const mapGoal = (docSnap: DocumentData): FinancialGoal => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    title: data.title ?? 'Untitled Goal',
    description: data.description ?? undefined,
    targetAmount: Number(data.targetAmount ?? 0),
    currentAmount: Number(data.currentAmount ?? 0),
    currency: data.currency ?? 'USD',
    category: data.category ?? 'general',
    targetDate: toDate(data.targetDate),
    isHomeCountry: typeof data.isHomeCountry === 'boolean' ? data.isHomeCountry : undefined,
    userId: data.userId ?? '',
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
    isCompleted: typeof data.isCompleted === 'boolean' ? data.isCompleted : undefined,
    isActive: data.isActive ?? true,
    priority: ['low', 'medium', 'high'].includes(data.priority) ? data.priority : 'medium',
    progress: Number(data.progress ?? 0),
    status: ['active', 'completed', 'paused', 'cancelled'].includes(data.status) ? data.status : 'active',
  };
};

const buildUserQuery = (collectionRef: ReturnType<typeof collection>, userId: string, extra: QueryConstraint[] = []) =>
  query(collectionRef, where('userId', '==', userId), orderBy('createdAt', 'desc'), ...extra);

const getDocsForUser = async <T>(
  collectionRef: ReturnType<typeof collection>,
  userId: string,
  mapper: (snap: DocumentData) => T,
  extra: QueryConstraint[] = [],
): Promise<T[]> => {
  const snapshot = await getDocs(buildUserQuery(collectionRef, userId, extra));
  return snapshot.docs.map(mapper);
};

const getPaginatedDocsForUser = async <T>({
  collectionRef,
  userId,
  mapper,
  pageSize = 20,
  lastDocSnapshot,
  extra = [],
}: {
  collectionRef: ReturnType<typeof collection>;
  userId: string;
  mapper: (snap: DocumentData) => T;
  pageSize?: number;
  lastDocSnapshot?: QueryDocumentSnapshot<DocumentData> | null;
  extra?: QueryConstraint[];
}): Promise<{ items: T[]; hasMore: boolean; lastDoc: QueryDocumentSnapshot<DocumentData> | null }> => {
  const constraints = [
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    ...(lastDocSnapshot ? [startAfter(lastDocSnapshot)] : []),
    limit(pageSize),
    ...extra,
  ];
  const snapshot = await getDocs(query(collectionRef, ...constraints));
  const items = snapshot.docs.map(mapper);
  return {
    items,
    hasMore: snapshot.docs.length === pageSize,
    lastDoc: snapshot.docs.at(-1) ?? null,
  };
};

const subscribeToUserDocs = <T>(
  collectionRef: ReturnType<typeof collection>,
  userId: string,
  mapper: (snap: DocumentData) => T,
  listener: (items: T[]) => void,
  onError?: (error: unknown) => void,
  extra: QueryConstraint[] = [],
) => {
  return onSnapshot(
    buildUserQuery(collectionRef, userId, extra),
    (snapshot) => {
      const items = snapshot.docs.map(mapper);
      listener(items);
    },
    (error) => onError?.(error),
  );
};

const writeTimestamps = () => ({
  updatedAt: serverTimestamp(),
  lastModifiedAt: serverTimestamp(),
});

const sanitizeRecurringPattern = (
  pattern?: PersonalExpense['recurringPattern']
): PersonalExpense['recurringPattern'] | undefined => {
  if (!pattern) {
    return undefined;
  }

  const hasFrequency = typeof pattern.frequency === 'string' && pattern.frequency.length > 0;
  const hasInterval = typeof pattern.interval === 'number' && Number.isFinite(pattern.interval);

  if (!hasFrequency || !hasInterval) {
    return undefined;
  }

  const sanitized: PersonalExpense['recurringPattern'] = {
    frequency: pattern.frequency,
    interval: pattern.interval,
  };

  if (pattern.startDate instanceof Date) {
    sanitized.startDate = pattern.startDate;
  }
  if (pattern.anchorDate instanceof Date) {
    sanitized.anchorDate = pattern.anchorDate;
  }
  if (pattern.endDate instanceof Date) {
    sanitized.endDate = pattern.endDate;
  }
  if (pattern.nextDueDate instanceof Date) {
    sanitized.nextDueDate = pattern.nextDueDate;
  }

  return sanitized;
};

const sanitizeExpensePayload = <T extends Partial<PersonalExpense>>(expense: T): T & Record<string, any> => {
  const payload: Record<string, any> = { ...expense };

  if ('recurringPattern' in payload) {
    const sanitizedPattern = sanitizeRecurringPattern(
      payload.recurringPattern as PersonalExpense['recurringPattern'] | undefined
    );

    if (sanitizedPattern) {
      payload.recurringPattern = sanitizedPattern;
    } else {
      delete payload.recurringPattern;
    }
  }

  Object.keys(payload).forEach((key) => {
    if (payload[key] === undefined) {
      delete payload[key];
    }
  });

  return payload as T;
};

type RecurringFrequency = NonNullable<PersonalExpense['recurringPattern']>['frequency'];

const frequencyToDays = (frequency?: RecurringFrequency) => {
  switch (frequency) {
    case 'daily':
      return 1;
    case 'weekly':
      return 7;
    case 'monthly':
      return 30;
    case 'yearly':
      return 365;
    default:
      return 30;
  }
};

const getNextDueDate = (
  pattern?: PersonalExpense['recurringPattern'],
  fromDate?: Date
) => {
  if (!pattern) return undefined;
  const interval = pattern.interval || 1;
  const baseSource =
    fromDate ??
    pattern.nextDueDate ??
    pattern.anchorDate ??
    pattern.startDate ??
    new Date();
  const next = new Date(baseSource.getTime());
  next.setDate(next.getDate() + frequencyToDays(pattern.frequency) * interval);
  if (pattern.endDate && next > pattern.endDate) {
    return undefined;
  }
  return next;
};

type CurrencyPreferenceSource = {
  currency?: string;
  primaryCurrency?: string;
  homeCurrency?: string;
};

export const personalFinanceService = {
  async getPersonalExpenses(
    userId: string,
    options?: { pageSize?: number; lastDocSnapshot?: QueryDocumentSnapshot<DocumentData> | null }
  ) {
    if (options?.pageSize || options?.lastDocSnapshot !== undefined) {
      return getPaginatedDocsForUser({
        collectionRef: expensesCollection,
        userId,
        mapper: mapPersonalExpense,
        pageSize: options.pageSize,
        lastDocSnapshot: options.lastDocSnapshot,
      });
    }
    return getDocsForUser(expensesCollection, userId, mapPersonalExpense);
  },
  async createPersonalExpense(expense: PersonalExpense) {
    const docRef = await addDoc(
      expensesCollection,
      sanitizeExpensePayload({
        ...expense,
        createdAt: serverTimestamp() as any,
        updatedAt: serverTimestamp() as any,
        lastModifiedAt: serverTimestamp() as any,
        date: expense.date ?? new Date(),
      } as any)
    );
    return docRef.id;
  },
  async updatePersonalExpense(expenseId: string, updates: Partial<PersonalExpense>) {
    const docRef = doc(db, 'personalExpenses', expenseId);
    await updateDoc(
      docRef,
      sanitizeExpensePayload({
        ...updates,
        ...writeTimestamps(),
      } as any)
    );
  },
  async deletePersonalExpense(expenseId: string) {
    const docRef = doc(db, 'personalExpenses', expenseId);
    await deleteDoc(docRef);
  },
  onPersonalExpensesChange(
    userId: string,
    listener: (items: PersonalExpense[]) => void,
    onError?: (error: unknown) => void,
  ) {
    return subscribeToUserDocs(expensesCollection, userId, mapPersonalExpense, listener, onError);
  },
  async getBudgets(userId: string) {
    return getDocsForUser(budgetsCollection, userId, mapBudget);
  },
  async createBudget(budget: Budget) {
    const docRef = await addDoc(budgetsCollection, {
      ...budget,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  },
  async updateBudget(budgetId: string, updates: Partial<Budget>) {
    const docRef = doc(db, 'budgets', budgetId);
    await updateDoc(docRef, {
      ...updates,
      ...writeTimestamps(),
    });
  },
  async deleteBudget(budgetId: string) {
    await deleteDoc(doc(db, 'budgets', budgetId));
  },
  onBudgetsChange(userId: string, listener: (items: Budget[]) => void, onError?: (error: unknown) => void) {
    return subscribeToUserDocs(budgetsCollection, userId, mapBudget, listener, onError);
  },
  async getFinancialGoals(userId: string) {
    return getDocsForUser(goalsCollection, userId, mapGoal);
  },
  async createFinancialGoal(goal: FinancialGoal) {
    const docRef = await addDoc(goalsCollection, {
      ...goal,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  },
  async updateFinancialGoal(goalId: string, updates: Partial<FinancialGoal>) {
    const docRef = doc(db, 'financialGoals', goalId);
    await updateDoc(docRef, {
      ...updates,
      ...writeTimestamps(),
    });
  },
  async deleteFinancialGoal(goalId: string) {
    await deleteDoc(doc(db, 'financialGoals', goalId));
  },
  onFinancialGoalsChange(
    userId: string,
    listener: (items: FinancialGoal[]) => void,
    onError?: (error: unknown) => void,
  ) {
    return subscribeToUserDocs(goalsCollection, userId, mapGoal, listener, onError);
  },
  automation: {
    async invalidateOnBudgetOrGoalChange(_userId: string) {},
    async invalidateOnExpenseChange(_userId: string) {},
    async invalidateUserCaches(_userId: string) {},
  },
  deriveCurrencyPreferences(
    settings?: CurrencyPreferenceSource,
    preferences?: CurrencyPreferenceSource,
  ) {
    const primaryCurrency =
      (preferences?.currency as string | undefined) ??
      (settings?.currency as string | undefined) ??
      (settings?.primaryCurrency as string | undefined) ??
      'USD';
    const homeCurrency =
      (preferences?.homeCurrency as string | undefined) ??
      (settings?.homeCurrency as string | undefined) ??
      primaryCurrency;

    return {
      currency: primaryCurrency,
      homeCurrency,
      primary: primaryCurrency,
      home: homeCurrency,
    };
  },
  async calculateComprehensiveBalance({
    personalExpenses = [],
    splitBalances = { owed: 0, owing: 0 },
    primaryCurrency = 'USD',
    homeCurrency = 'USD',
  }: {
    personalExpenses?: PersonalExpense[];
    splitBalances?: { owed?: number; owing?: number };
    primaryCurrency?: string;
    homeCurrency?: string;
  }) {
    const convertToPrimary = (amount: number, expense: PersonalExpense): number => {
      if (
        typeof expense.lockedExchangeRate === 'number' &&
        Number.isFinite(expense.lockedExchangeRate) &&
        expense.lockedExchangeRate > 0
      ) {
        return amount * expense.lockedExchangeRate;
      }
      return amount;
    };

    const localExpenses = personalExpenses
      .filter((expense) => !expense.isHomeCountry && expense.type === 'expense')
      .reduce((sum, expense) => sum + toNumber(expense.amount), 0);

    const localIncome = personalExpenses
      .filter((expense) => !expense.isHomeCountry && expense.type === 'income')
      .reduce((sum, expense) => sum + toNumber(expense.amount), 0);

    const homeStats = personalExpenses
      .filter((expense) => expense.isHomeCountry)
      .reduce(
        (acc, expense) => {
          const amount = toNumber(expense.amount);
          const converted = convertToPrimary(amount, expense);
          if (expense.type === 'income') {
            acc.nativeIncome += amount;
            acc.convertedIncome += converted;
          } else {
            acc.nativeExpenses += amount;
            acc.convertedExpenses += converted;
          }
          return acc;
        },
        {
          nativeIncome: 0,
          nativeExpenses: 0,
          convertedIncome: 0,
          convertedExpenses: 0,
        },
      );

    const homeNativeNet = homeStats.nativeIncome - homeStats.nativeExpenses;
    const homeConvertedNet = homeStats.convertedIncome - homeStats.convertedExpenses;

    const localNet = localIncome - localExpenses;
    const owed = toNumber(splitBalances.owed);
    const owing = toNumber(splitBalances.owing);
    const splitNet = owed - owing;

    const convertedTotal = localNet + homeConvertedNet + splitNet;

    return {
      primaryCurrency,
      homeCurrency,
      convertedTotal,
      breakdown: {
        local: {
          currency: primaryCurrency,
          income: localIncome,
          expenses: localExpenses,
          net: localNet,
        },
        home: {
          currency: homeCurrency,
          income: homeStats.nativeIncome,
          expenses: homeStats.nativeExpenses,
          net: homeNativeNet,
          convertedToPrimary: homeConvertedNet,
        },
        split: {
          currency: primaryCurrency,
          owed,
          owing,
          net: splitNet,
        },
      },
    };
  },
  getRecurringStats(_userId: string, _expenses: any[]) {
    return { totalRecurring: 0, upcoming: [] };
  },
  async forceProcessRecurring(_userId: string) {
    return { processed: true };
  },
  async processRecurringTransactions(
    userId: string,
    expenses: PersonalExpense[] = [],
    actions?: {
      addPersonalExpense?: (expense: PersonalExpense) => Promise<void> | void;
      updatePersonalExpense?: (expenseId: string, updates: Partial<PersonalExpense>) => Promise<void> | void;
      notifyRecurringRun?: (payload: {
        source: PersonalExpense;
        generatedExpense: PersonalExpense;
        dueDate: Date;
      }) => Promise<void> | void;
    },
  ) {
    if (!userId || !Array.isArray(expenses)) {
      return 0;
    }

    const now = new Date();
    const todayKey = now.toISOString().split('T')[0];
    let processed = 0;

    for (const expense of expenses) {
      if (!expense?.isRecurring || !expense.recurringPattern) continue;
      const status = expense.recurringStatus ?? 'active';
      if (status !== 'active') continue;
      if (expense.metadata && (expense.metadata as Record<string, unknown>).generatedFromRecurring) continue;
      const lastRun = typeof expense.metadata === 'object' ? (expense.metadata as Record<string, unknown>).lastRecurringRunOn : undefined;
      if (lastRun === todayKey) continue;

      const occurrences: Date[] = [];
      let pointer: Date | undefined = expense.recurringPattern.nextDueDate ?? expense.recurringPattern.anchorDate ?? expense.recurringPattern.startDate ?? expense.date;
      if (pointer) {
        pointer = new Date(pointer);
      }

      let iterations = 0;
      while (pointer && pointer <= now) {
        if (!expense.recurringPattern.endDate || pointer <= expense.recurringPattern.endDate) {
          occurrences.push(new Date(pointer));
        }
        const nextPointer = getNextDueDate(expense.recurringPattern, pointer);
        if (!nextPointer) {
          pointer = undefined;
          break;
        }
        if (nextPointer.getTime() === pointer.getTime()) {
          break;
        }
        pointer = nextPointer;
        iterations += 1;
        if (iterations > 24) {
          console.warn('⚠️ Recurring transaction exceeded safe iterations, stopping to avoid infinite loop', {
            expenseId: expense.id,
          });
          break;
        }
      }

      if (occurrences.length === 0) {
        continue;
      }

      let lastGeneratedDate: Date | undefined;
      for (const dueDate of occurrences) {
        const duplicate: PersonalExpense = {
          ...expense,
          id: `${expense.id}-clone-${dueDate.getTime()}`,
          date: dueDate,
          createdAt: now,
          updatedAt: now,
          lastModifiedAt: now,
          recurringParentId: expense.recurringParentId ?? expense.id,
          isRecurring: false,
          recurringPattern: undefined,
          recurringStatus: undefined,
          metadata: {
            ...(expense.metadata ?? {}),
            generatedFromRecurring: true,
            sourceRecurringId: expense.recurringParentId ?? expense.id,
            generatedAt: now.toISOString(),
          },
        };

        try {
          await actions?.addPersonalExpense?.(duplicate);
          await actions?.notifyRecurringRun?.({
            source: expense,
            generatedExpense: duplicate,
            dueDate,
          });
          lastGeneratedDate = dueDate;
          processed += 1;
        } catch (error) {
          console.warn('⚠️ Failed to add recurring transaction clone:', error);
        }
      }

      try {
        const lastOccurrence = occurrences[occurrences.length - 1];
        const next = getNextDueDate(expense.recurringPattern, lastOccurrence);
        const updates: Partial<PersonalExpense> = {
          recurringPattern: { ...expense.recurringPattern, nextDueDate: next },
          metadata: {
            ...expense.metadata,
            lastRecurringRunOn: todayKey,
            lastGeneratedAt: lastGeneratedDate?.toISOString(),
          },
        };
        if (!next) {
          updates.recurringStatus = 'ended';
        }
        await actions?.updatePersonalExpense?.(expense.id, updates);
      } catch (error) {
        console.warn('⚠️ Failed to update recurring transaction schedule:', error);
      }
    }

    return processed;
  },
  async checkAllBudgets(
    userId: string,
    budgets: Budget[] = [],
    personalExpenses: PersonalExpense[] = [],
    splitExpenses: Array<{ category?: string; amount?: number }> = [],
    transactions: Array<{ category?: string; amount?: number }> = [],
  ) {
    if (!userId) return 0;

    const combined = [...personalExpenses, ...splitExpenses, ...transactions];

    const totals = new Map<string, number>();
    combined.forEach((item: any) => {
      if (!item) return;
      const category = item.category ?? 'other';
      const amount = Number(item.amount ?? 0);
      totals.set(category, (totals.get(category) ?? 0) + amount);
    });

    let alerts = 0;
    budgets.forEach((budget) => {
      if (!budget?.isActive) {
        return;
      }
      const spent = totals.get(budget.category) ?? 0;
      const usage = budget.limit > 0 ? (spent / budget.limit) * 100 : 0;
      const threshold = budget.alertThreshold ?? 80;
      if (usage >= threshold) {
        alerts += 1;
      }
    });

    return alerts;
  },
};

export type BalanceBreakdown = Awaited<
  ReturnType<typeof personalFinanceService.calculateComprehensiveBalance>
>;

export default personalFinanceService;
