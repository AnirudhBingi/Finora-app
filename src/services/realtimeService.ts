import { EventEmitter } from 'events';

export interface RealtimeMessage {
  id: string;
  type: 'message' | 'notification' | 'community_update' | 'payment_update';
  data: any;
  timestamp: Date;
  userId?: string;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: Date;
  isRead: boolean;
}

export interface CommunityUpdate {
  type: 'reliability_score' | 'badge_earned' | 'friend_request' | 'listing_update';
  userId: string;
  data: any;
  timestamp: Date;
}

export class RealtimeService extends EventEmitter {
  private static instance: RealtimeService;
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private isConnected = false;
  private userId: string | null = null;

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
      // In real app, this would connect to your WebSocket server
      // this.ws = new WebSocket(`wss://your-api.com/ws?token=${token}&userId=${userId}`);
      
      // Mock WebSocket connection
      this.ws = {
        send: (data: string) => {
          // Mock sending data
          console.log('WebSocket send:', data);
        },
        close: () => {
          this.isConnected = false;
          this.emit('disconnected');
        },
        readyState: 1, // OPEN
      } as WebSocket;

      this.isConnected = true;
      this.reconnectAttempts = 0;
      this.emit('connected');

      // Set up message handling
      this.setupMessageHandling();

    } catch (error) {
      console.error('WebSocket connection failed:', error);
      this.handleReconnect();
    }
  }

  private setupMessageHandling() {
    // Mock message handling - in real app this would listen to WebSocket messages
    setInterval(() => {
      // Simulate incoming messages
      const mockMessages: RealtimeMessage[] = [
        {
          id: Date.now().toString(),
          type: 'message',
          data: {
            chatId: 'chat1',
            senderId: 'user2',
            senderName: 'Sarah Chen',
            content: 'Thanks for the quick response!',
            timestamp: new Date(),
          },
          timestamp: new Date(),
        },
        {
          id: (Date.now() + 1).toString(),
          type: 'notification',
          data: {
            title: 'New Badge Earned!',
            body: 'You\'ve earned the "Reliable Payer" badge.',
            type: 'badge',
          },
          timestamp: new Date(),
          userId: this.userId || '',
        },
      ];

      mockMessages.forEach(message => {
        this.handleIncomingMessage(message);
      });
    }, 10000); // Simulate messages every 10 seconds
  }

  private handleIncomingMessage(message: RealtimeMessage) {
    switch (message.type) {
      case 'message':
        this.emit('newMessage', message.data as ChatMessage);
        break;
      case 'notification':
        this.emit('newNotification', message.data);
        break;
      case 'community_update':
        this.emit('communityUpdate', message.data as CommunityUpdate);
        break;
      case 'payment_update':
        this.emit('paymentUpdate', message.data);
        break;
    }
  }

  sendMessage(chatId: string, content: string): void {
    if (!this.isConnected || !this.ws) {
      throw new Error('WebSocket not connected');
    }

    const message: ChatMessage = {
      id: Date.now().toString(),
      chatId,
      senderId: this.userId || '',
      senderName: 'You',
      content,
      timestamp: new Date(),
      isRead: false,
    };

    this.ws.send(JSON.stringify({
      type: 'message',
      data: message,
    }));

    // Emit locally for immediate UI update
    this.emit('newMessage', message);
  }

  sendTypingIndicator(chatId: string, isTyping: boolean): void {
    if (!this.isConnected || !this.ws) return;

    this.ws.send(JSON.stringify({
      type: 'typing',
      data: {
        chatId,
        userId: this.userId,
        isTyping,
      },
    }));
  }

  markMessageAsRead(messageId: string): void {
    if (!this.isConnected || !this.ws) return;

    this.ws.send(JSON.stringify({
      type: 'markRead',
      data: {
        messageId,
        userId: this.userId,
      },
    }));
  }

  joinChat(chatId: string): void {
    if (!this.isConnected || !this.ws) return;

    this.ws.send(JSON.stringify({
      type: 'joinChat',
      data: {
        chatId,
        userId: this.userId,
      },
    }));
  }

  leaveChat(chatId: string): void {
    if (!this.isConnected || !this.ws) return;

    this.ws.send(JSON.stringify({
      type: 'leaveChat',
      data: {
        chatId,
        userId: this.userId,
      },
    }));
  }

  subscribeToCommunityUpdates(): void {
    if (!this.isConnected || !this.ws) return;

    this.ws.send(JSON.stringify({
      type: 'subscribe',
      data: {
        channel: 'community',
        userId: this.userId,
      },
    }));
  }

  unsubscribeFromCommunityUpdates(): void {
    if (!this.isConnected || !this.ws) return;

    this.ws.send(JSON.stringify({
      type: 'unsubscribe',
      data: {
        channel: 'community',
        userId: this.userId,
      },
    }));
  }

  private handleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.emit('reconnectFailed');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

    setTimeout(() => {
      this.emit('reconnecting', this.reconnectAttempts);
      // Attempt to reconnect
      // this.connect(this.userId!, 'token');
    }, delay);
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.isConnected = false;
    this.userId = null;
    this.emit('disconnected');
  }

  isConnectedToServer(): boolean {
    return this.isConnected;
  }

  // Event listeners for components
  onNewMessage(callback: (message: ChatMessage) => void): void {
    this.on('newMessage', callback);
  }

  onNewNotification(callback: (notification: any) => void): void {
    this.on('newNotification', callback);
  }

  onCommunityUpdate(callback: (update: CommunityUpdate) => void): void {
    this.on('communityUpdate', callback);
  }

  onPaymentUpdate(callback: (update: any) => void): void {
    this.on('paymentUpdate', callback);
  }

  onConnected(callback: () => void): void {
    this.on('connected', callback);
  }

  onDisconnected(callback: () => void): void {
    this.on('disconnected', callback);
  }

  onReconnecting(callback: (attempt: number) => void): void {
    this.on('reconnecting', callback);
  }

  onReconnectFailed(callback: () => void): void {
    this.on('reconnectFailed', callback);
  }

  // Remove event listeners
  offNewMessage(callback: (message: ChatMessage) => void): void {
    this.off('newMessage', callback);
  }

  offNewNotification(callback: (notification: any) => void): void {
    this.off('newNotification', callback);
  }

  offCommunityUpdate(callback: (update: CommunityUpdate) => void): void {
    this.off('communityUpdate', callback);
  }

  offPaymentUpdate(callback: (update: any) => void): void {
    this.off('paymentUpdate', callback);
  }

  offConnected(callback: () => void): void {
    this.off('connected', callback);
  }

  offDisconnected(callback: () => void): void {
    this.off('disconnected', callback);
  }

  offReconnecting(callback: (attempt: number) => void): void {
    this.off('reconnecting', callback);
  }

  offReconnectFailed(callback: () => void): void {
    this.off('reconnectFailed', callback);
  }
} 