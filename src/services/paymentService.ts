import { MarketplaceTransaction, RoomListing, MarketplaceItem } from '../types';
import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  serverTimestamp,
  writeBatch,
  onSnapshot
} from 'firebase/firestore';
import { db } from './firebase';
import { sanitizeForFirestore } from '../utils/firestoreSanitizer';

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
  paymentMethod?: string;
  transactionFee?: number;
  description?: string;
  metadata?: Record<string, any>;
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

export interface PaymentMethod {
  id: string;
  userId: string;
  type: 'card' | 'bank' | 'wallet';
  last4?: string;
  brand?: string;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class PaymentService {
  // Real payment processing with Firebase integration
  static async createPaymentIntent(
    amount: number,
    buyerId: string,
    sellerId: string,
    listingId: string,
    listingType: 'room' | 'marketplace',
    useEscrow: boolean = false,
    paymentMethod?: string,
    description?: string,
    metadata?: Record<string, any>
  ): Promise<PaymentIntent> {
    try {
      console.log('🔄 Creating payment intent:', { amount, buyerId, sellerId, listingId, listingType });
      
      // Calculate transaction fee (2.9% + $0.30 for marketplace, 1% for room rentals)
      const transactionFee = listingType === 'marketplace' 
        ? (amount * 0.029) + 30 
        : amount * 0.01;
      
      const paymentIntent: Omit<PaymentIntent, 'id' | 'createdAt' | 'updatedAt'> = {
        amount,
        currency: 'USD',
        status: 'pending',
        buyerId,
        sellerId,
        listingId,
        listingType,
        paymentMethod,
        transactionFee: Math.round(transactionFee),
        description,
        metadata
      };

      if (useEscrow) {
        paymentIntent.escrowId = `escrow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      }

      // Save to Firebase
      const paymentIntentsRef = collection(db, "paymentIntents");
      const docRef = await addDoc(paymentIntentsRef, sanitizeForFirestore({
        ...paymentIntent,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }));

      const createdPaymentIntent: PaymentIntent = {
        ...paymentIntent,
        id: docRef.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      console.log('✅ Payment intent created:', docRef.id);
      
      // Update listing status
      await this.updateListingPaymentStatus(listingId, listingType, 'pending');
      
      return createdPaymentIntent;
    } catch (error) {
      console.error('❌ Failed to create payment intent:', error);
      throw error;
    }
  }

  static async processPayment(paymentIntentId: string): Promise<PaymentIntent> {
    try {
      console.log('🔄 Processing payment:', paymentIntentId);
      
      const paymentRef = doc(db, "paymentIntents", paymentIntentId);
      const paymentSnap = await getDoc(paymentRef);
      
      if (!paymentSnap.exists()) {
        throw new Error('Payment intent not found');
      }
      
      const paymentData = paymentSnap.data();
      
      // Simulate payment processing (in real app, this would call Stripe/PayPal)
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Update payment status to completed
      await updateDoc(paymentRef, {
        status: 'completed',
        updatedAt: serverTimestamp(),
      });
      
      // Update listing status
      await this.updateListingPaymentStatus(paymentData.listingId, paymentData.listingType, 'completed');
      
      // Create transaction record
      await this.createTransactionRecord(paymentData);
      
      // Update escrow if applicable
      if (paymentData.escrowId) {
        await this.updateEscrowBalance(paymentData.escrowId, paymentData.amount, 'add');
      }
      
      console.log('✅ Payment processed successfully');
      
      return {
        ...paymentData,
        id: paymentIntentId,
        status: 'completed',
        updatedAt: new Date(),
      } as PaymentIntent;
    } catch (error) {
      console.error('❌ Failed to process payment:', error);
      
      // Update payment status to failed
      const paymentRef = doc(db, "paymentIntents", paymentIntentId);
      await updateDoc(paymentRef, {
        status: 'failed',
        updatedAt: serverTimestamp(),
      });
      
      throw error;
    }
  }

  static async releaseEscrow(escrowId: string, sellerId: string): Promise<boolean> {
    try {
      console.log('🔄 Releasing escrow:', escrowId, 'to seller:', sellerId);
      
      // Find payment intent with this escrow ID
      const paymentIntentsRef = collection(db, "paymentIntents");
      const q = query(paymentIntentsRef, where("escrowId", "==", escrowId));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        throw new Error('Escrow not found');
      }
      
      const paymentDoc = querySnapshot.docs[0];
      const paymentData = paymentDoc.data();
      
      // Verify seller ID matches
      if (paymentData.sellerId !== sellerId) {
        throw new Error('Unauthorized escrow release');
      }
      
      // Update escrow balance
      await this.updateEscrowBalance(escrowId, paymentData.amount, 'release');
      
      // Update payment status
      await updateDoc(paymentDoc.ref, {
        status: 'completed',
        updatedAt: serverTimestamp(),
      });
      
      console.log('✅ Escrow released successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to release escrow:', error);
      throw error;
    }
  }

  static async refundPayment(paymentIntentId: string, reason: string): Promise<PaymentIntent> {
    try {
      console.log('🔄 Processing refund:', paymentIntentId, 'Reason:', reason);
      
      const paymentRef = doc(db, "paymentIntents", paymentIntentId);
      const paymentSnap = await getDoc(paymentRef);
      
      if (!paymentSnap.exists()) {
        throw new Error('Payment intent not found');
      }
      
      const paymentData = paymentSnap.data();
      
      // Simulate refund processing (in real app, this would call Stripe/PayPal)
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Update payment status to refunded
      await updateDoc(paymentRef, {
        status: 'refunded',
        updatedAt: serverTimestamp(),
        metadata: {
          ...paymentData.metadata,
          refundReason: reason,
          refundedAt: new Date().toISOString(),
        }
      });
      
      // Update listing status
      await this.updateListingPaymentStatus(paymentData.listingId, paymentData.listingType, 'refunded');
      
      // Update escrow if applicable
      if (paymentData.escrowId) {
        await this.updateEscrowBalance(paymentData.escrowId, paymentData.amount, 'refund');
      }
      
      console.log('✅ Refund processed successfully');
      
      return {
        ...paymentData,
        id: paymentIntentId,
        status: 'refunded',
        updatedAt: new Date(),
      } as PaymentIntent;
    } catch (error) {
      console.error('❌ Failed to process refund:', error);
      throw error;
    }
  }

  // Get user's payment methods
  static async getUserPaymentMethods(userId: string): Promise<PaymentMethod[]> {
    try {
      console.log('🔄 Getting payment methods for user:', userId);
      
      const paymentMethodsRef = collection(db, "paymentMethods");
      const q = query(
        paymentMethodsRef,
        where("userId", "==", userId),
        orderBy("isDefault", "desc"),
        orderBy("createdAt", "desc")
      );
      
      const querySnapshot = await getDocs(q);
      const paymentMethods: PaymentMethod[] = [];
      
      querySnapshot.forEach((doc) => {
        paymentMethods.push({ id: doc.id, ...doc.data() } as PaymentMethod);
      });
      
      console.log('✅ Payment methods retrieved:', paymentMethods.length);
      return paymentMethods;
    } catch (error) {
      console.error('❌ Failed to get payment methods:', error);
      return [];
    }
  }

  // Get user's escrow account
  static async getUserEscrowAccount(userId: string): Promise<EscrowAccount | null> {
    try {
      console.log('🔄 Getting escrow account for user:', userId);
      
      const escrowRef = collection(db, "escrowAccounts");
      const q = query(escrowRef, where("userId", "==", userId));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        console.log('ℹ️ No escrow account found for user');
        return null;
      }
      
      const escrowDoc = querySnapshot.docs[0];
      const escrowData = escrowDoc.data();
      
      console.log('✅ Escrow account retrieved');
      return { id: escrowDoc.id, ...escrowData } as EscrowAccount;
    } catch (error) {
      console.error('❌ Failed to get escrow account:', error);
      return null;
    }
  }

  // Get payment history for user
  static async getUserPaymentHistory(userId: string, limit: number = 50): Promise<PaymentIntent[]> {
    try {
      console.log('🔄 Getting payment history for user:', userId);
      
      const paymentIntentsRef = collection(db, "paymentIntents");
      const q = query(
        paymentIntentsRef,
        where("buyerId", "==", userId),
        orderBy("createdAt", "desc"),
        orderBy("updatedAt", "desc")
      );
      
      const querySnapshot = await getDocs(q);
      const payments: PaymentIntent[] = [];
      
      querySnapshot.forEach((doc) => {
        payments.push({ id: doc.id, ...doc.data() } as PaymentIntent);
      });
      
      console.log('✅ Payment history retrieved:', payments.length);
      return payments.slice(0, limit);
    } catch (error) {
      console.error('❌ Failed to get payment history:', error);
      return [];
    }
  }

  // Real-time payment status listener
  static onPaymentStatusChange(paymentIntentId: string, callback: (payment: PaymentIntent) => void): () => void {
    try {
      console.log('🔄 Setting up payment status listener for:', paymentIntentId);
      
      const paymentRef = doc(db, "paymentIntents", paymentIntentId);
      const unsubscribe = onSnapshot(paymentRef, (doc) => {
        if (doc.exists()) {
          const paymentData = { id: doc.id, ...doc.data() } as PaymentIntent;
          callback(paymentData);
        }
      });
      
      console.log('✅ Payment status listener set up');
      return unsubscribe;
    } catch (error) {
      console.error('❌ Failed to set up payment status listener:', error);
      return () => {};
    }
  }

  // Private helper methods
  private static async updateListingPaymentStatus(listingId: string, listingType: string, status: string): Promise<void> {
    try {
      const collectionName = listingType === 'room' ? 'roomListings' : 'marketplaceItems';
      const listingRef = doc(db, collectionName, listingId);
      
      await updateDoc(listingRef, {
        paymentStatus: status,
        updatedAt: serverTimestamp(),
      });
      
      console.log('✅ Listing payment status updated:', status);
    } catch (error) {
      console.error('❌ Failed to update listing payment status:', error);
    }
  }

  private static async createTransactionRecord(paymentData: any): Promise<void> {
    try {
      const transactionsRef = collection(db, "transactions");
      await addDoc(transactionsRef, sanitizeForFirestore({
        paymentIntentId: paymentData.id,
        amount: paymentData.amount,
        currency: paymentData.currency,
        buyerId: paymentData.buyerId,
        sellerId: paymentData.sellerId,
        listingId: paymentData.listingId,
        listingType: paymentData.listingType,
        transactionFee: paymentData.transactionFee,
        status: 'completed',
        createdAt: serverTimestamp(),
      }));
      
      console.log('✅ Transaction record created');
    } catch (error) {
      console.error('❌ Failed to create transaction record:', error);
    }
  }

  private static async updateEscrowBalance(escrowId: string, amount: number, action: 'add' | 'release' | 'refund'): Promise<void> {
    try {
      const escrowRef = collection(db, "escrowAccounts");
      const q = query(escrowRef, where("id", "==", escrowId));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const escrowDoc = querySnapshot.docs[0];
        const escrowData = escrowDoc.data();
        
        let newBalance = escrowData.balance || 0;
        let newPendingAmount = escrowData.pendingAmount || 0;
        
        switch (action) {
          case 'add':
            newPendingAmount += amount;
            break;
          case 'release':
            newPendingAmount -= amount;
            newBalance += amount;
            break;
          case 'refund':
            newPendingAmount -= amount;
            break;
        }
        
        await updateDoc(escrowDoc.ref, {
          balance: newBalance,
          pendingAmount: newPendingAmount,
          updatedAt: serverTimestamp(),
        });
        
        console.log('✅ Escrow balance updated:', action, amount);
      }
    } catch (error) {
      console.error('❌ Failed to update escrow balance:', error);
    }
  }
} 