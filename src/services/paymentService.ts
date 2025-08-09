import { MarketplaceTransaction, RoomListing, MarketplaceItem } from '../types';

export interface PaymentIntent {
  id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'refunded';
  escrowId?: string;
  buyerId: string;
  sellerId: string;
  listingId: string;
  listingType: 'room' | 'marketplace';
  createdAt: Date;
  updatedAt: Date;
}

export interface EscrowAccount {
  id: string;
  userId: string;
  balance: number;
  pendingAmount: number;
  transactions: PaymentIntent[];
  createdAt: Date;
  updatedAt: Date;
}

export class PaymentService {
  // Mock payment processing - in real app this would integrate with Stripe/PayPal
  static async createPaymentIntent(
    amount: number,
    buyerId: string,
    sellerId: string,
    listingId: string,
    listingType: 'room' | 'marketplace',
    useEscrow: boolean = false
  ): Promise<PaymentIntent> {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    const paymentIntent: PaymentIntent = {
      id: `pi_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      amount,
      currency: 'USD',
      status: 'pending',
      buyerId,
      sellerId,
      listingId,
      listingType,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (useEscrow) {
      paymentIntent.escrowId = `escrow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    return paymentIntent;
  }

  static async processPayment(paymentIntentId: string): Promise<PaymentIntent> {
    // Simulate payment processing
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Mock successful payment
    return {
      id: paymentIntentId,
      amount: 1000,
      currency: 'USD',
      status: 'completed',
      buyerId: 'buyer1',
      sellerId: 'seller1',
      listingId: 'listing1',
      listingType: 'marketplace',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  static async releaseEscrow(escrowId: string, sellerId: string): Promise<boolean> {
    // Simulate escrow release
    await new Promise(resolve => setTimeout(resolve, 1000));
    return true;
  }

  static async refundPayment(paymentIntentId: string, reason: string): Promise<PaymentIntent> {
    // Simulate refund processing
    await new Promise(resolve => setTimeout(resolve, 1500));

    return {
      id: paymentIntentId,
      amount: 1000,
      currency: 'USD',
      status: 'refunded',
      buyerId: 'buyer1',
      sellerId: 'seller1',
      listingId: 'listing1',
      listingType: 'marketplace',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  static async getEscrowAccount(userId: string): Promise<EscrowAccount> {
    // Mock escrow account data
    return {
      id: `escrow_${userId}`,
      userId,
      balance: 2500,
      pendingAmount: 500,
      transactions: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  static async createMarketplaceTransaction(
    transaction: Omit<MarketplaceTransaction, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<MarketplaceTransaction> {
    const newTransaction: MarketplaceTransaction = {
      id: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ...transaction,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return newTransaction;
  }

  static calculateEscrowFee(amount: number): number {
    // 2.9% + $0.30 for marketplace transactions
    return amount * 0.029 + 0.30;
  }

  static calculateSecurityDeposit(rentAmount: number): number {
    // Typically 1-2 months rent
    return rentAmount * 1.5;
  }

  static formatCurrency(amount: number, currency: string = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(amount);
  }
} 