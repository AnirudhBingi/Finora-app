/**
 * Shared types for Community services
 */

import type {
  MarketplaceItem,
  RoomListing,
  RoommateSearch,
  CommunityEvent,
  CommunityPost,
} from '../../../types/community';

export type UnifiedFeedItemType = 'post' | 'marketplace' | 'room' | 'roommate' | 'event';

type BaseFeedItem<TType extends UnifiedFeedItemType, TData> = {
  id: string;
  type: TType;
  data: TData;
  timestamp: Date;
  isNew?: boolean;
};

export type UnifiedFeedItem =
  | BaseFeedItem<'post', CommunityPost>
  | BaseFeedItem<'marketplace', MarketplaceItem>
  | BaseFeedItem<'room', RoomListing>
  | BaseFeedItem<'roommate', RoommateSearch>
  | BaseFeedItem<'event', CommunityEvent>;

