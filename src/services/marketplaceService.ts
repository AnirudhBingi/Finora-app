import { 
  firestore as firestoreService, 
  storage as storageService, 
  functions as functionsService
} from '../lib/firebase';
import { safeUploadImage, validateImageUri } from '../utils/imageUtils';
import { 
  RoomListing, 
  RoommateSearch, 
  MarketplaceItem, 
  MarketplaceTransaction,
  User,
  RoomListingStatus,
  MarketplaceItemStatus
} from '../types';

export class MarketplaceService {
  private static instance: MarketplaceService;

  private constructor() {}

  public static getInstance(): MarketplaceService {
    if (!MarketplaceService.instance) {
      MarketplaceService.instance = new MarketplaceService();
    }
    return MarketplaceService.instance;
  }

  // ==================== ROOM LISTINGS ====================

  /**
   * Create a new room listing
   */
  async createRoomListing(listingData: Omit<RoomListing, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      // Upload photos if provided
      let photoUrls: string[] = [];
      if (listingData.photos && listingData.photos.length > 0) {
        photoUrls = await Promise.all(
          listingData.photos.map(async (photo, index) => {
            const fileName = `room-listings/${listingData.userId}/${Date.now()}_${index}.jpg`;
            return await storageService.uploadFile(fileName, photo);
          })
        );
      }

      const listingId = await firestoreService.createDocument('roomListings', {
        ...listingData,
        photos: photoUrls,
        status: 'active',
        views: 0,
        inquiries: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      console.log('✅ Room listing created successfully:', listingId);
      return listingId;
    } catch (error) {
      console.error('❌ Failed to create room listing:', error);
      throw error;
    }
  }

  /**
   * Get room listings with filters
   */
  async getRoomListings(filters?: {
    city?: string;
    maxRent?: number;
    roomType?: 'private' | 'shared';
    petFriendly?: boolean;
    smokingAllowed?: boolean;
    lifestyleTags?: string[];
    status?: RoomListingStatus;
  }): Promise<RoomListing[]> {
    try {
      const queryFilters: Array<{ field: string; operator: any; value: any }> = [
        { field: 'status', operator: '==', value: filters?.status || 'active' }
      ];

      if (filters?.city) {
        queryFilters.push({ field: 'city', operator: '==', value: filters.city });
      }

      if (filters?.maxRent) {
        queryFilters.push({ field: 'rent', operator: '<=', value: filters.maxRent });
      }

      if (filters?.roomType) {
        queryFilters.push({ field: 'roomType', operator: '==', value: filters.roomType });
      }

      if (filters?.petFriendly !== undefined) {
        queryFilters.push({ field: 'petFriendly', operator: '==', value: filters.petFriendly });
      }

      if (filters?.smokingAllowed !== undefined) {
        queryFilters.push({ field: 'smokingAllowed', operator: '==', value: filters.smokingAllowed });
      }

      const listings = await firestoreService.queryDocuments<RoomListing>(
        'roomListings',
        queryFilters,
        'createdAt',
        'desc'
      );

      // Filter by lifestyle tags if provided
      if (filters?.lifestyleTags && filters.lifestyleTags.length > 0) {
        return listings.filter(listing => 
          listing.lifestyleTags?.some(tag => filters.lifestyleTags!.includes(tag))
        );
      }

      return listings;
    } catch (error) {
      console.error('❌ Failed to get room listings:', error);
      throw error;
    }
  }

  /**
   * Get room listing by ID
   */
  async getRoomListing(listingId: string): Promise<RoomListing | null> {
    try {
      const listing = await firestoreService.getDocument<RoomListing>('roomListings', listingId);
      
      if (listing) {
        // Increment view count
        await this.incrementListingViews(listingId);
      }

      return listing;
    } catch (error) {
      console.error('❌ Failed to get room listing:', error);
      throw error;
    }
  }

  /**
   * Update room listing
   */
  async updateRoomListing(listingId: string, updates: Partial<RoomListing>): Promise<void> {
    try {
      // Handle photo updates
      if (updates.photos) {
        const currentListing = await firestoreService.getDocument<RoomListing>('roomListings', listingId);
        if (currentListing) {
          // Delete old photos from storage
          for (const oldPhotoUrl of currentListing.photos || []) {
            try {
              await storageService.deleteFile(oldPhotoUrl);
            } catch (error) {
              console.log('⚠️ Failed to delete old photo:', error);
            }
          }

          // Upload new photos
          const newPhotoUrls = await Promise.all(
            updates.photos.map(async (photo, index) => {
              const fileName = `room-listings/${currentListing.userId}/${Date.now()}_${index}.jpg`;
              return await storageService.uploadFile(fileName, photo);
            })
          );

          updates.photos = newPhotoUrls;
        }
      }

      await firestoreService.updateDocument('roomListings', listingId, {
        ...updates,
        updatedAt: new Date()
      });

      console.log('✅ Room listing updated successfully');
    } catch (error) {
      console.error('❌ Failed to update room listing:', error);
      throw error;
    }
  }

  /**
   * Delete room listing
   */
  async deleteRoomListing(listingId: string): Promise<void> {
    try {
      const listing = await firestoreService.getDocument<RoomListing>('roomListings', listingId);
      
      if (listing) {
        // Delete photos from storage
        for (const photoUrl of listing.photos || []) {
          try {
            await storageService.deleteFile(photoUrl);
          } catch (error) {
            console.log('⚠️ Failed to delete photo:', error);
          }
        }

        // Delete the listing
        await firestoreService.deleteDocument('roomListings', listingId);
      }

      console.log('✅ Room listing deleted successfully');
    } catch (error) {
      console.error('❌ Failed to delete room listing:', error);
      throw error;
    }
  }

  // ==================== MARKETPLACE ITEMS ====================

  /**
   * Create a new marketplace item
   */
  async createMarketplaceItem(itemData: Omit<MarketplaceItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      // Upload photos if provided
      let photoUrls: string[] = [];
      if (itemData.photos && itemData.photos.length > 0) {
        photoUrls = await Promise.all(
          itemData.photos.map(async (photo, index) => {
            // Validate image URI before processing
            if (!validateImageUri(photo)) {
              throw new Error(`Invalid image file at index ${index}. Please select a valid image file.`);
            }
            
            const fileName = `marketplace-items/${itemData.userId}/${Date.now()}_${index}.jpg`;
            return await safeUploadImage(fileName, photo);
          })
        );
      }

      const itemId = await firestoreService.createDocument('marketplaceItems', {
        ...itemData,
        photos: photoUrls,
        status: 'available',
        views: 0,
        inquiries: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      console.log('✅ Marketplace item created successfully:', itemId);
      return itemId;
    } catch (error) {
      console.error('❌ Failed to create marketplace item:', error);
      throw error;
    }
  }

  /**
   * Get marketplace items with filters
   */
  async getMarketplaceItems(filters?: {
    category?: string;
    maxPrice?: number;
    condition?: string;
    city?: string;
    status?: MarketplaceItemStatus;
  }): Promise<MarketplaceItem[]> {
    try {
      const queryFilters: Array<{ field: string; operator: any; value: any }> = [
        { field: 'status', operator: '==', value: filters?.status || 'available' }
      ];

      if (filters?.category) {
        queryFilters.push({ field: 'category', operator: '==', value: filters.category });
      }

      if (filters?.maxPrice) {
        queryFilters.push({ field: 'price', operator: '<=', value: filters.maxPrice });
      }

      if (filters?.condition) {
        queryFilters.push({ field: 'condition', operator: '==', value: filters.condition });
      }

      if (filters?.city) {
        queryFilters.push({ field: 'city', operator: '==', value: filters.city });
      }

      const items = await firestoreService.queryDocuments<MarketplaceItem>(
        'marketplaceItems',
        queryFilters,
        'createdAt',
        'desc'
      );

      return items;
    } catch (error) {
      console.error('❌ Failed to get marketplace items:', error);
      throw error;
    }
  }

  /**
   * Get marketplace item by ID
   */
  async getMarketplaceItem(itemId: string): Promise<MarketplaceItem | null> {
    try {
      const item = await firestoreService.getDocument<MarketplaceItem>('marketplaceItems', itemId);
      
      if (item) {
        // Increment view count
        await this.incrementItemViews(itemId);
      }

      return item;
    } catch (error) {
      console.error('❌ Failed to get marketplace item:', error);
      throw error;
    }
  }

  /**
   * Update marketplace item
   */
  async updateMarketplaceItem(itemId: string, updates: Partial<MarketplaceItem>): Promise<void> {
    try {
      // Handle photo updates
      if (updates.photos) {
        const currentItem = await firestoreService.getDocument<MarketplaceItem>('marketplaceItems', itemId);
        if (currentItem) {
          // Delete old photos from storage
          for (const oldPhotoUrl of currentItem.photos || []) {
            try {
              await storageService.deleteFile(oldPhotoUrl);
            } catch (error) {
              console.log('⚠️ Failed to delete old photo:', error);
            }
          }

          // Upload new photos
          const newPhotoUrls = await Promise.all(
            updates.photos.map(async (photo, index) => {
              const fileName = `marketplace-items/${currentItem.userId}/${Date.now()}_${index}.jpg`;
              return await storageService.uploadFile(fileName, photo);
            })
          );

          updates.photos = newPhotoUrls;
        }
      }

      await firestoreService.updateDocument('marketplaceItems', itemId, {
        ...updates,
        updatedAt: new Date()
      });

      console.log('✅ Marketplace item updated successfully');
    } catch (error) {
      console.error('❌ Failed to update marketplace item:', error);
      throw error;
    }
  }

  /**
   * Delete marketplace item
   */
  async deleteMarketplaceItem(itemId: string): Promise<void> {
    try {
      const item = await firestoreService.getDocument<MarketplaceItem>('marketplaceItems', itemId);
      
      if (item) {
        // Delete photos from storage
        for (const photoUrl of item.photos || []) {
          try {
            await storageService.deleteFile(photoUrl);
          } catch (error) {
            console.log('⚠️ Failed to delete photo:', error);
          }
        }

        // Delete the item
        await firestoreService.deleteDocument('marketplaceItems', itemId);
      }

      console.log('✅ Marketplace item deleted successfully');
    } catch (error) {
      console.error('❌ Failed to delete marketplace item:', error);
      throw error;
    }
  }

  // ==================== ROOMMATE SEARCHES ====================

  /**
   * Create a new roommate search
   */
  async createRoommateSearch(searchData: Omit<RoommateSearch, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const searchId = await firestoreService.createDocument('roommateSearches', {
        ...searchData,
        status: 'active',
        responses: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      console.log('✅ Roommate search created successfully:', searchId);
      return searchId;
    } catch (error) {
      console.error('❌ Failed to create roommate search:', error);
      throw error;
    }
  }

  /**
   * Get roommate searches with filters
   */
  async getRoommateSearches(filters?: {
    city?: string;
    maxBudget?: number;
    lifestyle?: string[];
    status?: string;
  }): Promise<RoommateSearch[]> {
    try {
      const queryFilters: Array<{ field: string; operator: any; value: any }> = [
        { field: 'status', operator: '==', value: filters?.status || 'active' }
      ];

      if (filters?.city) {
        queryFilters.push({ field: 'city', operator: '==', value: filters.city });
      }

      if (filters?.maxBudget) {
        queryFilters.push({ field: 'maxBudget', operator: '<=', value: filters.maxBudget });
      }

      const searches = await firestoreService.queryDocuments<RoommateSearch>(
        'roommateSearches',
        queryFilters,
        'createdAt',
        'desc'
      );

      // Filter by lifestyle if provided
      if (filters?.lifestyle && filters.lifestyle.length > 0) {
        return searches.filter(search => 
          search.lifestyle?.some(tag => filters.lifestyle!.includes(tag))
        );
      }

      return searches;
    } catch (error) {
      console.error('❌ Failed to get roommate searches:', error);
      throw error;
    }
  }

  /**
   * Update roommate search
   */
  async updateRoommateSearch(searchId: string, updates: Partial<RoommateSearch>): Promise<void> {
    try {
      await firestoreService.updateDocument('roommateSearches', searchId, {
        ...updates,
        updatedAt: new Date()
      });

      console.log('✅ Roommate search updated successfully');
    } catch (error) {
      console.error('❌ Failed to update roommate search:', error);
      throw error;
    }
  }

  /**
   * Delete roommate search
   */
  async deleteRoommateSearch(searchId: string): Promise<void> {
    try {
      await firestoreService.deleteDocument('roommateSearches', searchId);
      console.log('✅ Roommate search deleted successfully');
    } catch (error) {
      console.error('❌ Failed to delete roommate search:', error);
      throw error;
    }
  }

  // ==================== INQUIRIES & RESPONSES ====================

  /**
   * Send inquiry for room listing
   */
  async sendRoomInquiry(listingId: string, fromUserId: string, message: string): Promise<string> {
    try {
      const inquiryId = await firestoreService.createDocument('roomInquiries', {
        listingId,
        fromUserId,
        message,
        status: 'pending',
        createdAt: new Date()
      });

      // Increment inquiry count
      await this.incrementListingInquiries(listingId);

      // Send notification to listing owner
      await this.sendInquiryNotification(listingId, fromUserId, 'room');

      console.log('✅ Room inquiry sent successfully');
      return inquiryId;
    } catch (error) {
      console.error('❌ Failed to send room inquiry:', error);
      throw error;
    }
  }

  /**
   * Send inquiry for marketplace item
   */
  async sendItemInquiry(itemId: string, fromUserId: string, message: string): Promise<string> {
    try {
      const inquiryId = await firestoreService.createDocument('itemInquiries', {
        itemId,
        fromUserId,
        message,
        status: 'pending',
        createdAt: new Date()
      });

      // Increment inquiry count
      await this.incrementItemInquiries(itemId);

      // Send notification to item owner
      await this.sendInquiryNotification(itemId, fromUserId, 'item');

      console.log('✅ Item inquiry sent successfully');
      return inquiryId;
    } catch (error) {
      console.error('❌ Failed to send item inquiry:', error);
      throw error;
    }
  }

  /**
   * Respond to roommate search
   */
  async respondToRoommateSearch(searchId: string, fromUserId: string, message: string): Promise<string> {
    try {
      const responseId = await firestoreService.createDocument('roommateSearchResponses', {
        searchId,
        fromUserId,
        message,
        status: 'pending',
        createdAt: new Date()
      });

      // Increment response count
      await this.incrementSearchResponses(searchId);

      // Send notification to search owner
      await this.sendInquiryNotification(searchId, fromUserId, 'search');

      console.log('✅ Roommate search response sent successfully');
      return responseId;
    } catch (error) {
      console.error('❌ Failed to send roommate search response:', error);
      throw error;
    }
  }

  // ==================== TRANSACTIONS ====================

  /**
   * Create marketplace transaction
   */
  async createTransaction(transactionData: Omit<MarketplaceTransaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const transactionId = await firestoreService.createDocument('marketplaceTransactions', {
        ...transactionData,
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date()
      });

      console.log('✅ Marketplace transaction created successfully:', transactionId);
      return transactionId;
    } catch (error) {
      console.error('❌ Failed to create marketplace transaction:', error);
      throw error;
    }
  }

  /**
   * Get user's transactions
   */
  async getUserTransactions(userId: string): Promise<MarketplaceTransaction[]> {
    try {
      const transactions = await firestoreService.queryDocuments<MarketplaceTransaction>(
        'marketplaceTransactions',
        [
          { field: 'buyerId', operator: '==', value: userId }
        ],
        'createdAt',
        'desc'
      );

      return transactions;
    } catch (error) {
      console.error('❌ Failed to get user transactions:', error);
      throw error;
    }
  }

  /**
   * Update transaction status
   */
  async updateTransactionStatus(transactionId: string, status: string, notes?: string): Promise<void> {
    try {
      await firestoreService.updateDocument('marketplaceTransactions', transactionId, {
        status,
        notes,
        updatedAt: new Date()
      });

      console.log('✅ Transaction status updated successfully');
    } catch (error) {
      console.error('❌ Failed to update transaction status:', error);
      throw error;
    }
  }

  // ==================== UTILITY FUNCTIONS ====================

  /**
   * Increment listing view count
   */
  private async incrementListingViews(listingId: string): Promise<void> {
    try {
      const listing = await firestoreService.getDocument<RoomListing>('roomListings', listingId);
      if (listing) {
        await firestoreService.updateDocument('roomListings', listingId, {
          views: (listing.views || 0) + 1
        });
      }
    } catch (error) {
      console.error('❌ Failed to increment listing views:', error);
    }
  }

  /**
   * Increment listing inquiry count
   */
  private async incrementListingInquiries(listingId: string): Promise<void> {
    try {
      const listing = await firestoreService.getDocument<RoomListing>('roomListings', listingId);
      if (listing) {
        await firestoreService.updateDocument('roomListings', listingId, {
          inquiries: (listing.inquiries || 0) + 1
        });
      }
    } catch (error) {
      console.error('❌ Failed to increment listing inquiries:', error);
    }
  }

  /**
   * Increment item view count
   */
  private async incrementItemViews(itemId: string): Promise<void> {
    try {
      const item = await firestoreService.getDocument<MarketplaceItem>('marketplaceItems', itemId);
      if (item) {
        await firestoreService.updateDocument('marketplaceItems', itemId, {
          views: (item.views || 0) + 1
        });
      }
    } catch (error) {
      console.error('❌ Failed to increment item views:', error);
    }
  }

  /**
   * Increment item inquiry count
   */
  private async incrementItemInquiries(itemId: string): Promise<void> {
    try {
      const item = await firestoreService.getDocument<MarketplaceItem>('marketplaceItems', itemId);
      if (item) {
        await firestoreService.updateDocument('marketplaceItems', itemId, {
          inquiries: (item.inquiries || 0) + 1
        });
      }
    } catch (error) {
      console.error('❌ Failed to increment item inquiries:', error);
    }
  }

  /**
   * Increment search response count
   */
  private async incrementSearchResponses(searchId: string): Promise<void> {
    try {
      const search = await firestoreService.getDocument<RoommateSearch>('roommateSearches', searchId);
      if (search) {
        await firestoreService.updateDocument('roommateSearches', searchId, {
          responses: (search.responses || 0) + 1
        });
      }
    } catch (error) {
      console.error('❌ Failed to increment search responses:', error);
    }
  }

  /**
   * Send inquiry notification
   */
  private async sendInquiryNotification(itemId: string, fromUserId: string, type: 'room' | 'item' | 'search'): Promise<void> {
    try {
      let ownerId = '';
      let title = '';

      if (type === 'room') {
        const listing = await firestoreService.getDocument<RoomListing>('roomListings', itemId);
        if (listing) {
          ownerId = listing.userId;
          title = `New inquiry for ${listing.title}`;
        }
      } else if (type === 'item') {
        const item = await firestoreService.getDocument<MarketplaceItem>('marketplaceItems', itemId);
        if (item) {
          ownerId = item.userId;
          title = `New inquiry for ${item.title}`;
        }
      } else if (type === 'search') {
        const search = await firestoreService.getDocument<RoommateSearch>('roommateSearches', itemId);
        if (search) {
          ownerId = search.userId;
          title = `New response to your roommate search`;
        }
      }

      if (ownerId && title) {
        await firestoreService.createDocument('notifications', {
          userId: ownerId,
          type: 'inquiry',
          title,
          message: 'Someone is interested in your listing!',
          data: {
            itemId,
            fromUserId,
            type
          },
          isRead: false,
          createdAt: new Date()
        });
      }
    } catch (error) {
      console.error('❌ Failed to send inquiry notification:', error);
    }
  }

  // ==================== REAL-TIME SUBSCRIPTIONS ====================

  /**
   * Subscribe to room listings updates
   */
  subscribeToRoomListings(
    filters: Array<{ field: string; operator: any; value: any }> = [],
    callback: (listings: RoomListing[]) => void
  ): () => void {
    return firestoreService.subscribeToCollection(
      'roomListings',
      callback,
      filters,
      'createdAt',
      'desc'
    );
  }

  /**
   * Subscribe to marketplace items updates
   */
  subscribeToMarketplaceItems(
    filters: Array<{ field: string; operator: any; value: any }> = [],
    callback: (items: MarketplaceItem[]) => void
  ): () => void {
    return firestoreService.subscribeToCollection(
      'marketplaceItems',
      callback,
      filters,
      'createdAt',
      'desc'
    );
  }

  /**
   * Subscribe to user's listings
   */
  subscribeToUserListings(
    userId: string,
    callback: (listings: RoomListing[]) => void
  ): () => void {
    return firestoreService.subscribeToCollection(
      'roomListings',
      callback,
      [{ field: 'userId', operator: '==', value: userId }],
      'createdAt',
      'desc'
    );
  }

  /**
   * Subscribe to user's marketplace items
   */
  subscribeToUserItems(
    userId: string,
    callback: (items: MarketplaceItem[]) => void
  ): () => void {
    return firestoreService.subscribeToCollection(
      'marketplaceItems',
      callback,
      [{ field: 'userId', operator: '==', value: userId }],
      'createdAt',
      'desc'
    );
  }
}

// Export singleton instance
export const marketplaceService = MarketplaceService.getInstance();
export default marketplaceService; 