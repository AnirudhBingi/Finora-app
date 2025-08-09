import { 
  RoomListing, 
  RoommateSearch, 
  MarketplaceItem, 
  MarketplaceTransaction,
  User 
} from '../types';

export class MarketplaceService {
  
  /**
   * Get all room listings
   */
  static getRoomListings(filters?: {
    city?: string;
    maxRent?: number;
    roomType?: 'private' | 'shared';
    petFriendly?: boolean;
    smokingAllowed?: boolean;
    lifestyleTags?: string[];
  }): RoomListing[] {
    // In real app, this would fetch from database
    // For now, return mock data
    const listings: RoomListing[] = [
      {
        id: 'room_1',
        userId: 'user_1',
        userName: 'Sarah Johnson',
        userReliabilityScore: 92,
        title: 'Cozy Private Room in Downtown',
        description: 'Beautiful private room in a quiet neighborhood. Close to campus and public transport.',
        rent: 1200,
        currency: 'USD',
        deposit: 1200,
        utilities: 150,
        address: '123 Main St',
        city: 'Boston',
        state: 'MA',
        zipCode: '02101',
        roomType: 'private',
        furnished: true,
        availableFrom: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        leaseTerm: '12_months',
        photos: ['https://via.placeholder.com/300x200'],
        lifestyleTags: ['quiet', 'tidy', 'no_smoking'],
        petFriendly: false,
        smokingAllowed: false,
        contactPhone: '+1-555-0123',
        contactEmail: 'sarah@email.com',
        availableForViewing: true,
        viewingTimes: ['Weekdays 6-8 PM', 'Weekends 10 AM-2 PM'],
        status: 'active',
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(),
        escrowEnabled: true,
        escrowAmount: 1200,
        escrowStatus: 'pending'
      },
      {
        id: 'room_2',
        userId: 'user_2',
        userName: 'Mike Chen',
        userReliabilityScore: 88,
        title: 'Shared Room Near University',
        description: 'Large shared room in a student-friendly apartment. Great for international students.',
        rent: 800,
        currency: 'USD',
        deposit: 800,
        utilities: 100,
        address: '456 College Ave',
        city: 'Boston',
        state: 'MA',
        zipCode: '02115',
        roomType: 'shared',
        furnished: true,
        availableFrom: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        leaseTerm: 'monthly',
        photos: ['https://via.placeholder.com/300x200'],
        lifestyleTags: ['social', 'studious', 'clean'],
        petFriendly: true,
        smokingAllowed: false,
        contactPhone: '+1-555-0456',
        contactEmail: 'mike@email.com',
        availableForViewing: true,
        viewingTimes: ['Weekdays 5-7 PM'],
        status: 'active',
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(),
        escrowEnabled: false
      }
    ];
    
    // Apply filters
    if (filters) {
      return listings.filter(listing => {
        if (filters.city && listing.city !== filters.city) return false;
        if (filters.maxRent && listing.rent > filters.maxRent) return false;
        if (filters.roomType && listing.roomType !== filters.roomType) return false;
        if (filters.petFriendly !== undefined && listing.petFriendly !== filters.petFriendly) return false;
        if (filters.smokingAllowed !== undefined && listing.smokingAllowed !== filters.smokingAllowed) return false;
        if (filters.lifestyleTags && filters.lifestyleTags.length > 0) {
          const hasMatchingTag = filters.lifestyleTags.some(tag => 
            listing.lifestyleTags.includes(tag)
          );
          if (!hasMatchingTag) return false;
        }
        return true;
      });
    }
    
    return listings;
  }
  
  /**
   * Get roommate searches
   */
  static getRoommateSearches(filters?: {
    city?: string;
    maxBudget?: number;
    roommateCount?: number;
    lifestyleTags?: string[];
  }): RoommateSearch[] {
    // In real app, this would fetch from database
    const searches: RoommateSearch[] = [
      {
        id: 'search_1',
        userId: 'user_3',
        userName: 'Emma Rodriguez',
        userReliabilityScore: 85,
        title: 'Looking for Quiet Roommate',
        description: 'Graduate student looking for a quiet, tidy roommate. Prefer someone who respects study time.',
        budget: {
          min: 800,
          max: 1200,
          currency: 'USD'
        },
        preferredCities: ['Boston', 'Cambridge'],
        maxDistance: 10,
        lifestyleTags: ['quiet', 'tidy', 'studious'],
        petFriendly: false,
        smokingAllowed: false,
        roommateCount: 1,
        genderPreference: 'any',
        ageRange: {
          min: 22,
          max: 30
        },
        moveInDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        leaseTerm: '12_months',
        contactPhone: '+1-555-0789',
        contactEmail: 'emma@email.com',
        status: 'active',
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        updatedAt: new Date()
      }
    ];
    
    // Apply filters
    if (filters) {
      return searches.filter(search => {
        if (filters.city && !search.preferredCities.includes(filters.city)) return false;
        if (filters.maxBudget && search.budget.max > filters.maxBudget) return false;
        if (filters.roommateCount && search.roommateCount !== filters.roommateCount) return false;
        if (filters.lifestyleTags && filters.lifestyleTags.length > 0) {
          const hasMatchingTag = filters.lifestyleTags.some(tag => 
            search.lifestyleTags.includes(tag)
          );
          if (!hasMatchingTag) return false;
        }
        return true;
      });
    }
    
    return searches;
  }
  
  /**
   * Get marketplace items
   */
  static getMarketplaceItems(filters?: {
    category?: MarketplaceItem['category'];
    maxPrice?: number;
    condition?: MarketplaceItem['condition'];
    city?: string;
  }): MarketplaceItem[] {
    // In real app, this would fetch from database
    const items: MarketplaceItem[] = [
      {
        id: 'item_1',
        userId: 'user_4',
        userName: 'David Kim',
        userReliabilityScore: 90,
        title: 'Complete Room Setup Bundle',
        description: 'Moving out sale! Complete room setup including bed, desk, chair, and storage unit.',
        category: 'furniture',
        condition: 'good',
        price: 300,
        currency: 'USD',
        isNegotiable: true,
        photos: ['https://via.placeholder.com/300x200'],
        pickupLocation: '456 Oak St, Boston, MA',
        city: 'Boston',
        availableFrom: new Date(),
        availableUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        isBundle: true,
        bundleItems: ['item_2', 'item_3'],
        bundleDiscount: 20,
        status: 'available',
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(),
        pickupScheduling: true,
        availablePickupTimes: ['Weekdays 6-8 PM', 'Weekends 10 AM-4 PM']
      },
      {
        id: 'item_2',
        userId: 'user_4',
        userName: 'David Kim',
        userReliabilityScore: 90,
        title: 'IKEA Desk and Chair',
        description: 'Like new IKEA desk with matching chair. Perfect for studying.',
        category: 'furniture',
        condition: 'like_new',
        price: 80,
        currency: 'USD',
        isNegotiable: false,
        photos: ['https://via.placeholder.com/300x200'],
        pickupLocation: '456 Oak St, Boston, MA',
        city: 'Boston',
        availableFrom: new Date(),
        availableUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        isBundle: false,
        status: 'available',
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(),
        pickupScheduling: true,
        availablePickupTimes: ['Weekdays 6-8 PM', 'Weekends 10 AM-4 PM']
      }
    ];
    
    // Apply filters
    if (filters) {
      return items.filter(item => {
        if (filters.category && item.category !== filters.category) return false;
        if (filters.maxPrice && item.price > filters.maxPrice) return false;
        if (filters.condition && item.condition !== filters.condition) return false;
        if (filters.city && item.city !== filters.city) return false;
        return true;
      });
    }
    
    return items;
  }
  
  /**
   * Create a room listing
   */
  static createRoomListing(listing: Omit<RoomListing, 'id' | 'createdAt' | 'updatedAt'>): RoomListing {
    const newListing: RoomListing = {
      ...listing,
      id: `room_${Date.now()}`,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    // In real app, this would save to database
    return newListing;
  }
  
  /**
   * Create a roommate search
   */
  static createRoommateSearch(search: Omit<RoommateSearch, 'id' | 'createdAt' | 'updatedAt'>): RoommateSearch {
    const newSearch: RoommateSearch = {
      ...search,
      id: `search_${Date.now()}`,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    // In real app, this would save to database
    return newSearch;
  }
  
  /**
   * Create a marketplace item
   */
  static createMarketplaceItem(item: Omit<MarketplaceItem, 'id' | 'createdAt' | 'updatedAt'>): MarketplaceItem {
    const newItem: MarketplaceItem = {
      ...item,
      id: `item_${Date.now()}`,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    // In real app, this would save to database
    return newItem;
  }
  
  /**
   * Create a marketplace transaction
   */
  static createTransaction(transaction: Omit<MarketplaceTransaction, 'id' | 'createdAt' | 'updatedAt'>): MarketplaceTransaction {
    const newTransaction: MarketplaceTransaction = {
      ...transaction,
      id: `transaction_${Date.now()}`,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    // In real app, this would save to database
    return newTransaction;
  }
  
  /**
   * Get user's listings
   */
  static getUserListings(userId: string): {
    rooms: RoomListing[];
    searches: RoommateSearch[];
    items: MarketplaceItem[];
  } {
    const rooms = this.getRoomListings().filter(room => room.userId === userId);
    const searches = this.getRoommateSearches().filter(search => search.userId === userId);
    const items = this.getMarketplaceItems().filter(item => item.userId === userId);
    
    return { rooms, searches, items };
  }
  
  /**
   * Search listings by keyword
   */
  static searchListings(keyword: string): {
    rooms: RoomListing[];
    searches: RoommateSearch[];
    items: MarketplaceItem[];
  } {
    const keywordLower = keyword.toLowerCase();
    
    const rooms = this.getRoomListings().filter(room => 
      room.title.toLowerCase().includes(keywordLower) ||
      room.description.toLowerCase().includes(keywordLower) ||
      room.city.toLowerCase().includes(keywordLower)
    );
    
    const searches = this.getRoommateSearches().filter(search => 
      search.title.toLowerCase().includes(keywordLower) ||
      search.description.toLowerCase().includes(keywordLower)
    );
    
    const items = this.getMarketplaceItems().filter(item => 
      item.title.toLowerCase().includes(keywordLower) ||
      item.description.toLowerCase().includes(keywordLower)
    );
    
    return { rooms, searches, items };
  }
} 