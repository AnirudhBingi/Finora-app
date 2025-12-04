/**
 * AI Confirmation & Safety System
 * 
 * Ensures all AI-suggested actions require explicit user confirmation
 * Implements the "AI suggests, user decides" principle
 */

export type ConfirmationType = 
  | 'expense_create'
  | 'expense_edit'
  | 'split_bill'
  | 'budget_create'
  | 'budget_adjust'
  | 'goal_create'
  | 'settlement_suggest'
  | 'friend_add'
  | 'group_create'
  | 'category_change'
  | 'recurring_detect';

export interface AIConfirmationRequest {
  id: string;
  type: ConfirmationType;
  title: string;
  message: string;
  data: any;
  preview?: any;
  reasoning?: string;
  confidence?: number;
  actions: ConfirmationAction[];
  safetyLevel: 'safe' | 'caution' | 'danger';
  timestamp: Date;
}

export interface ConfirmationAction {
  id: string;
  label: string;
  type: 'confirm' | 'edit' | 'cancel';
  icon?: string;
  style?: 'primary' | 'secondary' | 'danger';
  onPress: () => void | Promise<void>;
}

export interface ConfirmationHistory {
  requestId: string;
  type: ConfirmationType;
  action: 'confirmed' | 'edited' | 'cancelled';
  timestamp: Date;
  data: any;
}

export class AIConfirmationSystem {
  private static instance: AIConfirmationSystem;
  private confirmationQueue: AIConfirmationRequest[] = [];
  private history: ConfirmationHistory[] = [];
  private listeners: Set<(request: AIConfirmationRequest | null) => void> = new Set();

  static getInstance(): AIConfirmationSystem {
    if (!AIConfirmationSystem.instance) {
      AIConfirmationSystem.instance = new AIConfirmationSystem();
    }
    return AIConfirmationSystem.instance;
  }

  /**
   * Request user confirmation for AI action
   */
  requestConfirmation(
    type: ConfirmationType,
    data: any,
    options?: {
      title?: string;
      message?: string;
      reasoning?: string;
      confidence?: number;
    }
  ): Promise<{ confirmed: boolean; data?: any }> {
    return new Promise((resolve) => {
      const request: AIConfirmationRequest = {
        id: `confirm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type,
        title: options?.title || this.getDefaultTitle(type),
        message: options?.message || this.getDefaultMessage(type, data),
        data,
        preview: this.generatePreview(type, data),
        reasoning: options?.reasoning,
        confidence: options?.confidence,
        safetyLevel: this.getSafetyLevel(type),
        timestamp: new Date(),
        actions: [
          {
            id: 'confirm',
            label: this.getConfirmLabel(type),
            type: 'confirm',
            icon: 'checkmark-circle',
            style: 'primary',
            onPress: async () => {
              this.recordHistory(request.id, type, 'confirmed', data);
              this.removeFromQueue(request.id);
              resolve({ confirmed: true, data });
            },
          },
          {
            id: 'edit',
            label: 'Edit Details',
            type: 'edit',
            icon: 'create',
            style: 'secondary',
            onPress: async () => {
              this.recordHistory(request.id, type, 'edited', data);
              this.removeFromQueue(request.id);
              resolve({ confirmed: false, data });
            },
          },
          {
            id: 'cancel',
            label: 'Cancel',
            type: 'cancel',
            icon: 'close-circle',
            style: 'danger',
            onPress: async () => {
              this.recordHistory(request.id, type, 'cancelled', data);
              this.removeFromQueue(request.id);
              resolve({ confirmed: false });
            },
          },
        ],
      };

      this.addToQueue(request);
    });
  }

  /**
   * Subscribe to confirmation requests
   */
  subscribe(listener: (request: AIConfirmationRequest | null) => void): () => void {
    this.listeners.add(listener);
    // Send current request if any
    const current = this.confirmationQueue[0];
    if (current) {
      listener(current);
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Add confirmation to queue
   */
  private addToQueue(request: AIConfirmationRequest): void {
    this.confirmationQueue.push(request);
    this.notifyListeners();
  }

  /**
   * Remove confirmation from queue
   */
  private removeFromQueue(requestId: string): void {
    this.confirmationQueue = this.confirmationQueue.filter(r => r.id !== requestId);
    this.notifyListeners();
  }

  /**
   * Notify all listeners
   */
  private notifyListeners(): void {
    const current = this.confirmationQueue[0] || null;
    this.listeners.forEach(listener => listener(current));
  }

  /**
   * Record confirmation history
   */
  private recordHistory(
    requestId: string,
    type: ConfirmationType,
    action: 'confirmed' | 'edited' | 'cancelled',
    data: any
  ): void {
    this.history.push({
      requestId,
      type,
      action,
      timestamp: new Date(),
      data,
    });

    // Keep only last 100 records
    if (this.history.length > 100) {
      this.history = this.history.slice(-100);
    }
  }

  /**
   * Get confirmation statistics
   */
  getStats(): {
    totalRequests: number;
    confirmed: number;
    edited: number;
    cancelled: number;
    confirmationRate: number;
  } {
    const total = this.history.length;
    const confirmed = this.history.filter(h => h.action === 'confirmed').length;
    const edited = this.history.filter(h => h.action === 'edited').length;
    const cancelled = this.history.filter(h => h.action === 'cancelled').length;

    return {
      totalRequests: total,
      confirmed,
      edited,
      cancelled,
      confirmationRate: total > 0 ? (confirmed / total) * 100 : 0,
    };
  }

  /**
   * Generate preview based on confirmation type
   */
  private generatePreview(type: ConfirmationType, data: any): any {
    switch (type) {
      case 'expense_create':
        return {
          type: 'expense',
          amount: data.amount,
          category: data.category,
          description: data.description,
          date: data.date,
          merchant: data.merchant,
        };

      case 'split_bill':
        return {
          type: 'split',
          total: data.totalAmount,
          participants: data.participants,
          splitMethod: data.splitMethod,
          breakdown: data.splitData,
        };

      case 'budget_create':
        return {
          type: 'budget',
          category: data.category,
          amount: data.amount,
          period: data.period || 'monthly',
        };

      case 'settlement_suggest':
        return {
          type: 'settlement',
          from: data.from,
          to: data.to,
          amount: data.amount,
          method: 'manual', // Always manual
        };

      default:
        return { type: 'generic', data };
    }
  }

  /**
   * Get default title for confirmation type
   */
  private getDefaultTitle(type: ConfirmationType): string {
    const titles: { [key in ConfirmationType]: string } = {
      expense_create: 'Create Expense?',
      expense_edit: 'Edit Expense?',
      split_bill: 'Create Split Expense?',
      budget_create: 'Create Budget?',
      budget_adjust: 'Adjust Budget?',
      goal_create: 'Create Financial Goal?',
      settlement_suggest: 'Settle Balance?',
      friend_add: 'Add Friend?',
      group_create: 'Create Group?',
      category_change: 'Change Category?',
      recurring_detect: 'Mark as Recurring?',
    };
    return titles[type];
  }

  /**
   * Get default message for confirmation type
   */
  private getDefaultMessage(type: ConfirmationType, data: any): string {
    switch (type) {
      case 'expense_create':
        return `Create expense of $${data.amount} for ${data.description}?`;
      case 'split_bill':
        return `Split $${data.totalAmount} among ${data.participants.length} people?`;
      case 'budget_create':
        return `Create $${data.amount} budget for ${data.category}?`;
      case 'settlement_suggest':
        return `Navigate to settle screen to pay ${data.to}?`;
      default:
        return 'Confirm this action?';
    }
  }

  /**
   * Get confirm button label
   */
  private getConfirmLabel(type: ConfirmationType): string {
    const labels: { [key in ConfirmationType]: string } = {
      expense_create: 'Create Expense',
      expense_edit: 'Save Changes',
      split_bill: 'Create Split',
      budget_create: 'Create Budget',
      budget_adjust: 'Adjust Budget',
      goal_create: 'Create Goal',
      settlement_suggest: 'Go to Settle Up',
      friend_add: 'Add Friend',
      group_create: 'Create Group',
      category_change: 'Change Category',
      recurring_detect: 'Mark Recurring',
    };
    return labels[type];
  }

  /**
   * Get safety level for confirmation type
   */
  private getSafetyLevel(type: ConfirmationType): 'safe' | 'caution' | 'danger' {
    // Settlement is CAUTION - never executes payment, only navigates
    if (type === 'settlement_suggest') return 'caution';
    
    // All creation/modification actions are SAFE with confirmation
    return 'safe';
  }

  /**
   * Clear confirmation history
   */
  clearHistory(): void {
    this.history = [];
  }

  /**
   * Get recent confirmation history
   */
  getRecentHistory(limit: number = 10): ConfirmationHistory[] {
    return this.history.slice(-limit).reverse();
  }

  /**
   * Check if user tends to confirm AI suggestions
   */
  getUserTrustScore(): number {
    const stats = this.getStats();
    if (stats.totalRequests < 5) return 0.5; // Not enough data
    return stats.confirmationRate / 100;
  }
}

export const aiConfirmationSystem = AIConfirmationSystem.getInstance();

