// CRYPTO BYPASS: Force crypto to be available before any Firebase operations
if (typeof global.crypto === 'undefined') {
  global.crypto = {} as any;
}

if (!(global.crypto as any).getRandomBase64) {
  (global.crypto as any).getRandomBase64 = (length: number) => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * length));
    }
    return result;
  };
  console.log("✅ Realtime service crypto bypass implemented");
}

import { firestore as db } from '../lib/firebase';
import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  onSnapshot, 
  query, 
  where, 
  orderBy, 
  limit, 
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { EventEmitter } from 'events';

export interface RealtimeMessage {
  id: string;
  type: 'message' | 'notification' | 'community_update' | 'payment_update' | 'expense_update' | 'group_update';
  data: any;
  timestamp: Date;
  userId?: string;
  targetUserId?: string;
  groupId?: string;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: Date;
  isRead: boolean;
  messageType?: 'text' | 'image' | 'file' | 'expense';
}

export interface CommunityUpdate {
  type: 'reliability_score' | 'badge_earned' | 'friend_request' | 'listing_update' | 'expense_shared' | 'group_activity';
  userId: string;
  data: any;
  timestamp: Date;
  targetUsers?: string[];
}

export interface RealtimeConnection {
  isConnected: boolean;
  connectionType: 'websocket' | 'firebase' | 'offline';
  lastHeartbeat: Date;
  latency: number;
}

export class RealtimeService extends EventEmitter {
  private static instance: RealtimeService;
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private isConnected = false;
  private userId: string | null = null;
  private connectionType: 'websocket' | 'firebase' | 'offline' = 'offline';
  private firebaseListeners: Map<string, () => void> = new Map();
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private lastHeartbeat = new Date();
  private latency = 0;

  private constructor() {
    super();
  }

  static getInstance(): RealtimeService {
    if (!RealtimeService.instance) {
      RealtimeService.instance = new RealtimeService();
    }
    return RealtimeService.instance;
  }

  async connect(userId: string, token: string): Promise<void> {
    this.userId = userId;
    
    try {
      // Try WebSocket connection first
      await this.connectWebSocket(token);
    } catch (error) {
      console.warn('WebSocket connection failed, falling back to Firebase:', error);
      await this.connectFirebase();
    }
  }

  private async connectWebSocket(token: string): Promise<void> {
    try {
      // In production, this would connect to your WebSocket server
      // For now, we'll simulate a WebSocket connection
      const wsUrl = `wss://your-api.com/ws?token=${token}&userId=${this.userId}`;
      
      // Simulate WebSocket connection attempt
      await new Promise((resolve, reject) => {
        setTimeout(() => {
          // Simulate connection success/failure
          if (Math.random() > 0.3) { // 70% success rate
            resolve(true);
          } else {
            reject(new Error('WebSocket connection failed'));
          }
        }, 1000);
      });

      // Create mock WebSocket with enhanced functionality
      this.ws = {
        send: (data: string) => {
          this.handleWebSocketSend(data);
        },
        close: () => {
          this.isConnected = false;
          this.connectionType = 'offline';
          this.emit('disconnected');
        },
        readyState: 1, // OPEN
        addEventListener: (event: string, listener: any) => {
          // Mock event listener
        },
        removeEventListener: (event: string, listener: any) => {
          // Mock event listener removal
        },
      } as WebSocket;

      this.isConnected = true;
      this.connectionType = 'websocket';
      this.reconnectAttempts = 0;
      this.emit('connected');
      this.startHeartbeat();

      // Set up message handling
      this.setupWebSocketMessageHandling();

    } catch (error) {
      console.error('WebSocket connection failed:', error);
      throw error;
    }
  }

  private async connectFirebase(): Promise<void> {
    try {
      console.log('🔄 Connecting to Firebase real-time listeners');
      
      this.connectionType = 'firebase';
      this.isConnected = true;
      this.emit('connected');
      
      // Set up Firebase real-time listeners
      await this.setupFirebaseListeners();
      
      console.log('✅ Firebase real-time connection established');
    } catch (error) {
      console.error('Firebase connection failed:', error);
      this.connectionType = 'offline';
      this.isConnected = false;
      this.emit('disconnected');
      throw error;
    }
  }

  private async setupFirebaseListeners(): Promise<void> {
    if (!this.userId) return;

    try {
      // Listen for user-specific notifications
      const notificationsRef = collection(db, "notifications");
      const notificationsQuery = query(
        notificationsRef,
        where("userId", "==", this.userId),
        where("isRead", "==", false),
        orderBy("createdAt", "desc"),
        limit(50)
      );

      const unsubscribeNotifications = onSnapshot(notificationsQuery, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const notification = { id: change.doc.id, ...change.doc.data() };
            this.emit('notification', notification);
          }
        });
      });

      this.firebaseListeners.set('notifications', unsubscribeNotifications);

      // Listen for chat messages
      const chatMessagesRef = collection(db, "chatMessages");
      const chatQuery = query(
        chatMessagesRef,
        where("targetUserId", "==", this.userId),
        orderBy("timestamp", "desc"),
        limit(100)
      );

      const unsubscribeChat = onSnapshot(chatQuery, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const message = { id: change.doc.id, ...change.doc.data() };
            this.emit('message', message);
          }
        });
      });

      this.firebaseListeners.set('chat', unsubscribeChat);

      // Listen for community updates
      const communityUpdatesRef = collection(db, "communityUpdates");
      const communityQuery = query(
        communityUpdatesRef,
        where("targetUsers", "array-contains", this.userId),
        orderBy("timestamp", "desc"),
        limit(50)
      );

      const unsubscribeCommunity = onSnapshot(communityQuery, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const update = { id: change.doc.id, ...change.doc.data() };
            this.emit('community_update', update);
          }
        });
      });

      this.firebaseListeners.set('community', unsubscribeCommunity);

      // Listen for expense updates in user's groups
      const expensesRef = collection(db, "expenses");
      const expensesQuery = query(
        expensesRef,
        where("participants", "array-contains", this.userId),
        orderBy("updatedAt", "desc"),
        limit(50)
      );

      const unsubscribeExpenses = onSnapshot(expensesQuery, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'modified' || change.type === 'added') {
            const expense = { id: change.doc.id, ...change.doc.data() };
            this.emit('expense_update', expense);
          }
        });
      });

      this.firebaseListeners.set('expenses', unsubscribeExpenses);

    } catch (error) {
      console.error('Failed to set up Firebase listeners:', error);
      throw error;
    }
  }

  private setupWebSocketMessageHandling() {
    // Simulate incoming WebSocket messages
    setInterval(() => {
      if (this.isConnected && this.connectionType === 'websocket') {
        this.simulateIncomingMessage();
      }
    }, 5000); // Simulate message every 5 seconds
  }

  private simulateIncomingMessage() {
    const messageTypes = ['notification', 'message', 'community_update', 'expense_update'];
    const randomType = messageTypes[Math.floor(Math.random() * messageTypes.length)];
    
    const mockMessage: RealtimeMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: randomType as any,
      data: this.generateMockMessageData(randomType),
      timestamp: new Date(),
      userId: this.userId || undefined,
    };

    this.emit(randomType, mockMessage);
  }

  private generateMockMessageData(type: string): any {
    switch (type) {
      case 'notification':
        return {
          title: 'New expense shared',
          body: 'John shared a new expense with you',
          type: 'expense_shared',
          actionUrl: '/expenses/123'
        };
      case 'message':
        return {
          chatId: 'chat_123',
          senderName: 'John Doe',
          content: 'Hey, I just added that expense we discussed',
          messageType: 'text'
        };
      case 'community_update':
        return {
          type: 'reliability_score',
          score: 95,
          change: '+5',
          reason: 'On-time payment'
        };
      case 'expense_update':
        return {
          expenseId: 'exp_123',
          action: 'modified',
          amount: 25.50,
          description: 'Lunch'
        };
      default:
        return {};
    }
  }

  private handleWebSocketSend(data: string): void {
    try {
      const message = JSON.parse(data);
      console.log('📤 WebSocket message sent:', message);
      
      // Process the message and emit appropriate events
      this.processOutgoingMessage(message);
      
    } catch (error) {
      console.error('Failed to process WebSocket message:', error);
    }
  }

  private processOutgoingMessage(message: any): void {
    // Handle different types of outgoing messages
    switch (message.type) {
      case 'chat_message':
        this.handleChatMessage(message);
        break;
      case 'expense_update':
        this.handleExpenseUpdate(message);
        break;
      case 'notification':
        this.handleNotification(message);
        break;
      default:
        console.log('Unknown message type:', message.type);
    }
  }

  private async handleChatMessage(message: any): Promise<void> {
    try {
      // Save chat message to Firebase
      const chatMessagesRef = collection(db, "chatMessages");
      await addDoc(chatMessagesRef, {
        chatId: message.chatId,
        senderId: message.senderId,
        senderName: message.senderName,
        content: message.content,
        timestamp: serverTimestamp(),
        isRead: false,
        messageType: message.messageType || 'text'
      });

      console.log('✅ Chat message saved to Firebase');
    } catch (error) {
      console.error('Failed to save chat message:', error);
    }
  }

  private async handleExpenseUpdate(message: any): Promise<void> {
    try {
      // Update expense in Firebase
      const expenseRef = doc(db, "expenses", message.expenseId);
      await updateDoc(expenseRef, {
        ...message.data,
        updatedAt: serverTimestamp()
      });

      console.log('✅ Expense update saved to Firebase');
    } catch (error) {
      console.error('Failed to update expense:', error);
    }
  }

  private async handleNotification(message: any): Promise<void> {
    try {
      // Save notification to Firebase
      const notificationsRef = collection(db, "notifications");
      await addDoc(notificationsRef, {
        userId: message.targetUserId,
        title: message.data.title,
        body: message.data.body,
        type: message.data.type,
        actionUrl: message.data.actionUrl,
        isRead: false,
        createdAt: serverTimestamp()
      });

      console.log('✅ Notification saved to Firebase');
    } catch (error) {
      console.error('Failed to save notification:', error);
    }
  }

  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      if (this.isConnected) {
        this.sendHeartbeat();
      }
    }, 30000); // Send heartbeat every 30 seconds
  }

  private sendHeartbeat(): void {
    const startTime = Date.now();
    
    if (this.ws && this.connectionType === 'websocket') {
      this.ws.send(JSON.stringify({ type: 'heartbeat', timestamp: startTime }));
      
      // Simulate response time
      setTimeout(() => {
        this.lastHeartbeat = new Date();
        this.latency = Date.now() - startTime;
        this.emit('heartbeat', { latency: this.latency });
      }, Math.random() * 100 + 50); // 50-150ms latency
    }
  }

  async sendMessage(message: RealtimeMessage): Promise<void> {
    if (!this.isConnected) {
      throw new Error('Not connected to real-time service');
    }

    try {
      if (this.connectionType === 'websocket' && this.ws) {
        // Send via WebSocket
        this.ws.send(JSON.stringify(message));
      } else if (this.connectionType === 'firebase') {
        // Send via Firebase
        await this.sendMessageViaFirebase(message);
      }
      
      console.log('✅ Message sent successfully');
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  }

  private async sendMessageViaFirebase(message: RealtimeMessage): Promise<void> {
    try {
      const messagesRef = collection(db, "realtimeMessages");
      await addDoc(messagesRef, {
        ...message,
        timestamp: serverTimestamp(),
        status: 'sent'
      });
      
      console.log('✅ Message sent via Firebase');
    } catch (error) {
      console.error('Failed to send message via Firebase:', error);
      throw error;
    }
  }

  getConnectionStatus(): RealtimeConnection {
    return {
      isConnected: this.isConnected,
      connectionType: this.connectionType,
      lastHeartbeat: this.lastHeartbeat,
      latency: this.latency
    };
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    // Clean up Firebase listeners
    this.firebaseListeners.forEach((unsubscribe) => {
      unsubscribe();
    });
    this.firebaseListeners.clear();

    // Clear heartbeat interval
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    this.isConnected = false;
    this.connectionType = 'offline';
    this.emit('disconnected');
  }

  // Public methods for sending specific types of messages
  async sendChatMessage(chatId: string, content: string, messageType: 'text' | 'image' | 'file' | 'expense' = 'text'): Promise<void> {
    const message: RealtimeMessage = {
      id: `chat_${Date.now()}`,
      type: 'message',
      data: {
        chatId,
        content,
        messageType,
        senderId: this.userId,
        senderName: 'You', // This would come from user profile
        timestamp: new Date()
      },
      timestamp: new Date(),
      userId: this.userId || undefined
    };

    await this.sendMessage(message);
  }

  async sendNotification(targetUserId: string, title: string, body: string, type: string, actionUrl?: string): Promise<void> {
    const message: RealtimeMessage = {
      id: `notif_${Date.now()}`,
      type: 'notification',
      data: {
        title,
        body,
        type,
        actionUrl
      },
      timestamp: new Date(),
      userId: this.userId || undefined,
      targetUserId
    };

    await this.sendMessage(message);
  }

  async sendCommunityUpdate(type: string, data: any, targetUsers?: string[]): Promise<void> {
    const message: RealtimeMessage = {
      id: `community_${Date.now()}`,
      type: 'community_update',
      data: {
        type,
        ...data
      },
      timestamp: new Date(),
      userId: this.userId || undefined,
      targetUserId: targetUsers?.[0]
    };

    await this.sendMessage(message);
  }
} 