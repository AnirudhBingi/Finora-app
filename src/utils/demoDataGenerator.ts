import { Expense, Chore, Transaction, User } from '../types';

/**
 * Generate demo data for testing reliability scoring
 */
export class DemoDataGenerator {
  static generateDemoExpenses(userId: string): Expense[] {
    const now = new Date();
    const expenses: Expense[] = [];
    
    // Generate 10 split expenses over the last 30 days
    for (let i = 0; i < 10; i++) {
      const date = new Date(now.getTime() - (i * 3) * 24 * 60 * 60 * 1000);
      const dueDate = new Date(date.getTime() + 7 * 24 * 60 * 60 * 1000);
      
      expenses.push({
        id: `expense_${i}`,
        title: `Split Expense ${i + 1}`,
        amount: 50 + (i * 10),
        currency: 'USD',
        category: 'Food',
        paidBy: userId,
        splitBetween: [userId, `friend_${i % 3}`],
        groupId: `group_${i % 2}`,
        date: date,
        dueDate: dueDate,
        isDraft: false,
        description: `Demo split expense ${i + 1}`,
        tags: ['demo'],
        createdAt: date,
        updatedAt: date
      });
    }
    
    return expenses;
  }

  static generateDemoChores(userId: string): Chore[] {
    const now = new Date();
    const chores: Chore[] = [];
    
    // Generate 15 chores over the last 30 days
    for (let i = 0; i < 15; i++) {
      const date = new Date(now.getTime() - (i * 2) * 24 * 60 * 60 * 1000);
      const dueDate = new Date(date.getTime() + 3 * 24 * 60 * 60 * 1000);
      const completedAt = i < 12 ? new Date(date.getTime() + (i % 4) * 24 * 60 * 60 * 1000) : undefined;
      
      chores.push({
        id: `chore_${i}`,
        title: `Demo Chore ${i + 1}`,
        description: `Demo chore description ${i + 1}`,
        category: ['Cleaning', 'Maintenance', 'Shopping'][i % 3],
        assignedTo: userId,
        groupId: `group_${i % 2}`,
        points: 10 + (i % 5) * 5,
        dueDate: dueDate,
        completedAt: completedAt,
        completedBy: completedAt ? userId : undefined,
        isRecurring: i % 4 === 0,
        recurringPattern: i % 4 === 0 ? 'weekly' : undefined,
        priorityLevel: ['low', 'medium', 'high'][i % 3] as 'low' | 'medium' | 'high',
        status: completedAt ? 'completed' : (dueDate < now ? 'overdue' : 'pending'),
        createdBy: userId,
        createdAt: date,
        verificationType: 'group_approval',
        verificationStatus: completedAt ? 'approved' : 'pending',
        estimatedDuration: 30 + (i % 3) * 15,
        actualDuration: completedAt ? 25 + (i % 4) * 10 : undefined,
        tags: ['demo'],
        choreType: ['individual', 'group', 'grab'][i % 3] as 'individual' | 'group' | 'grab',
        grabStatus: i % 3 === 2 ? 'available' : undefined
      });
    }
    
    return chores;
  }

  static generateDemoTransactions(userId: string, expenses: Expense[]): Transaction[] {
    const transactions: Transaction[] = [];
    
    // Generate settlement transactions for most expenses
    expenses.forEach((expense, index) => {
      if (index < 8) { // 8 out of 10 expenses settled
        const settlementDate = new Date(expense.date.getTime() + (index % 3 + 1) * 24 * 60 * 60 * 1000);
        const amount = expense.amount - (expense.amount / expense.splitBetween.length);
        
        transactions.push({
          id: `transaction_${index}`,
          fromUserId: expense.splitBetween[1],
          toUserId: userId,
          amount: amount,
          currency: expense.currency,
          description: `Settlement for ${expense.title}`,
          date: settlementDate,
          type: 'settlement'
        });
      }
    });
    
    return transactions;
  }

  static generateDemoUsers(): User[] {
    return [
      {
        id: 'user_1',
        name: 'John Doe',
        email: 'john@example.com',
        profileImage: null,
        phone: '+1234567890',
        location: 'New York, NY',
        useCase: 'personal',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'user_2', 
        name: 'Jane Smith',
        email: 'jane@example.com',
        profileImage: null,
        phone: '+1234567891',
        location: 'Los Angeles, CA',
        useCase: 'personal',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'user_3',
        name: 'Mike Johnson',
        email: 'mike@example.com',
        profileImage: null,
        phone: '+1234567892',
        location: 'Chicago, IL',
        useCase: 'personal',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
  }

  /**
   * Generate complete demo dataset for a user
   */
  static generateCompleteDemoData(userId: string) {
    const expenses = this.generateDemoExpenses(userId);
    const chores = this.generateDemoChores(userId);
    const transactions = this.generateDemoTransactions(userId, expenses);
    const friends = this.generateDemoUsers();
    
    return {
      expenses,
      chores,
      transactions,
      friends
    };
  }
}
