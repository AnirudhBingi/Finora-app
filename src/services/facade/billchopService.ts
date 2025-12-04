type ReminderPayload = {
  id?: string;
  userId?: string;
  creditorId?: string;
  creditorName?: string;
  amount?: number;
  currency?: string;
  dueDate?: Date;
  // Optional metadata used by Billchop flows
  expenseId?: string;
  reminderDate?: Date;
  urgency?: string;
  autoRemind?: boolean;
  frequency?: string;
};

const createId = (prefix: string) => `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

const reminders = new Map<string, ReminderPayload>();
export interface BillchopTemplate {
  id: string;
  userId?: string;
  name: string;
  category: string;
  description?: string;
  participants: string[];
  splitMethod: 'equal' | 'percentage' | 'custom';
}

const templates = new Map<string, BillchopTemplate>();

export const billchopService = {
  templates: {
    async list(_userId?: string) {
      return Array.from(templates.values());
    },
    async suggestions(filters?: { userId?: string; category?: string; limit?: number }) {
      let results = Array.from(templates.values());
      if (filters?.userId) {
        results = results.filter((template) => template.userId === filters.userId);
      }
      if (filters?.category) {
        results = results.filter((template) => template.category === filters.category);
      }
      if (filters?.limit !== undefined) {
        results = results.slice(0, filters.limit);
      }
      return results;
    },
    async create(_userId: string, data: any) {
      const id = createId('template');
      templates.set(id, { id, participants: [], splitMethod: 'equal', ...data });
      return id;
    },
    async apply(_templateId: string) {
      return;
    },
    warmup: async () => {}
  },
  reminders: {
    async warmup() {},
    async schedule(payload: ReminderPayload) {
      const id = payload.id ?? createId('reminder');
      reminders.set(id, { ...payload, id });
      return id;
    },
    async sendGentle(_payload: ReminderPayload) {},
    async cancel(reminderId: string) {
      reminders.delete(reminderId);
    },
    subscribe(_cb: (items: ReminderPayload[]) => void) {
      return () => {};
    }
  },
  calculations: {
    calculateParticipantAmount(
      amount: number,
      participants: number,
      splitMethod: 'equal' | 'percentage' | 'custom',
      userId: string,
      splitPercentages?: Record<string, number>,
      splitAmounts?: Record<string, number>
    ) {
      if (!participants) return 0;
      
      if (splitMethod === 'percentage' && splitPercentages && splitPercentages[userId] !== undefined) {
        return Number(((amount * splitPercentages[userId]) / 100).toFixed(2));
      }
      
      if (splitMethod === 'custom' && splitAmounts && splitAmounts[userId] !== undefined) {
        return Number(splitAmounts[userId].toFixed(2));
      }
      
      // Default to equal split
      return Number((amount / participants).toFixed(2));
    },
    validateParticipantSelection(participants: string[], _splitMethod?: string, _groupId?: string) {
      if (!participants || participants.length === 0) {
        return { isValid: false, errors: ['no_participants'] as string[] };
      }
      return { isValid: true, errors: [] as string[] };
    },
    extractParticipantNames(
      participantIds: string[],
      friends: Array<{ id: string; name?: string }> = [],
      currentUserId?: string,
      currentUserName?: string
    ) {
      const friendMap = new Map(friends.map((friend) => [friend.id, friend.name ?? 'Friend']));
      return participantIds.map((id) => {
        if (id === currentUserId && currentUserName) {
          return currentUserName;
        }
        return friendMap.get(id) ?? 'Friend';
      });
    },
    extractGroupParticipantNames(
      members: Array<{ id: string; name?: string }> | string[],
      friends: Array<{ id: string; name?: string }> = []
    ) {
      const normalized = Array.isArray(members)
        ? members.map((member: any) => {
            if (typeof member === 'string') {
              return { id: member, name: undefined };
            }
            return member;
          })
        : [];
      const friendMap = new Map(friends.map((friend) => [friend.id, friend.name ?? 'Group Member']));
      return normalized.map((member) => friendMap.get(member.id) ?? member.name ?? 'Group Member');
    }
  },
  expenses: {
    async list(_userId: string) {
      return [];
    }
  },
  groups: {
    async cleanupDemoGroups(_userId: string) {
      return 0;
    },
  },
  sync: {
    expenses: {
      async create(data: any) {
        return { id: createId('expense'), ...data };
      },
      async update(_id: string, _updates: Partial<any>) {},
      async delete(_id: string) {}
    },
    settlements: {
      async create(data: any) {
        return { id: createId('settlement'), ...data };
      }
    }
  }
};

export default billchopService;

