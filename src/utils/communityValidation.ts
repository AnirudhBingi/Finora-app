export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

export interface CommunityPostData {
  title: string;
  content: string;
  images?: string[];
  category?: string;
  tags?: string[];
}

export interface MarketplaceItemData {
  title: string;
  description: string;
  price: string;
  category: string;
  condition: string;
  images?: string[];
}

export interface RoomListingData {
  title: string;
  description: string;
  price: string;
  location: string;
  roomType: string;
  images?: string[];
}

export interface EventData {
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  category: string;
}

export const validateCommunityPost = (data: CommunityPostData): ValidationResult => {
  const errors: Record<string, string> = {};

  // Title validation
  if (!data.title || data.title.trim().length === 0) {
    errors.title = 'Title is required';
  } else if (data.title.trim().length < 3) {
    errors.title = 'Title must be at least 3 characters long';
  } else if (data.title.trim().length > 100) {
    errors.title = 'Title must be less than 100 characters';
  }

  // Content validation
  if (!data.content || data.content.trim().length === 0) {
    errors.content = 'Content is required';
  } else if (data.content.trim().length < 10) {
    errors.content = 'Content must be at least 10 characters long';
  } else if (data.content.trim().length > 2000) {
    errors.content = 'Content must be less than 2000 characters';
  }

  // Category validation
  if (data.category && data.category.trim().length === 0) {
    errors.category = 'Category cannot be empty';
  }

  // Tags validation
  if (data.tags && data.tags.length > 5) {
    errors.tags = 'Maximum 5 tags allowed';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const validateMarketplaceItem = (data: MarketplaceItemData): ValidationResult => {
  const errors: Record<string, string> = {};

  // Title validation
  if (!data.title || data.title.trim().length === 0) {
    errors.title = 'Title is required';
  } else if (data.title.trim().length < 3) {
    errors.title = 'Title must be at least 3 characters long';
  } else if (data.title.trim().length > 100) {
    errors.title = 'Title must be less than 100 characters';
  }

  // Description validation
  if (!data.description || data.description.trim().length === 0) {
    errors.description = 'Description is required';
  } else if (data.description.trim().length < 10) {
    errors.description = 'Description must be at least 10 characters long';
  } else if (data.description.trim().length > 1000) {
    errors.description = 'Description must be less than 1000 characters';
  }

  // Price validation
  if (!data.price || data.price.trim().length === 0) {
    errors.price = 'Price is required';
  } else {
    const priceValue = parseFloat(data.price.replace(/[^0-9.]/g, ''));
    if (isNaN(priceValue) || priceValue <= 0) {
      errors.price = 'Please enter a valid price';
    } else if (priceValue > 1000000) {
      errors.price = 'Price must be less than $1,000,000';
    }
  }

  // Category validation
  if (!data.category || data.category.trim().length === 0) {
    errors.category = 'Category is required';
  }

  // Condition validation
  if (!data.condition || data.condition.trim().length === 0) {
    errors.condition = 'Condition is required';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const validateRoomListing = (data: RoomListingData): ValidationResult => {
  const errors: Record<string, string> = {};

  // Title validation
  if (!data.title || data.title.trim().length === 0) {
    errors.title = 'Title is required';
  } else if (data.title.trim().length < 3) {
    errors.title = 'Title must be at least 3 characters long';
  } else if (data.title.trim().length > 100) {
    errors.title = 'Title must be less than 100 characters';
  }

  // Description validation
  if (!data.description || data.description.trim().length === 0) {
    errors.description = 'Description is required';
  } else if (data.description.trim().length < 10) {
    errors.description = 'Description must be at least 10 characters long';
  } else if (data.description.trim().length > 1000) {
    errors.description = 'Description must be less than 1000 characters';
  }

  // Price validation
  if (!data.price || data.price.trim().length === 0) {
    errors.price = 'Price is required';
  } else {
    const priceValue = parseFloat(data.price.replace(/[^0-9.]/g, ''));
    if (isNaN(priceValue) || priceValue <= 0) {
      errors.price = 'Please enter a valid price';
    } else if (priceValue > 10000) {
      errors.price = 'Price must be less than $10,000 per month';
    }
  }

  // Location validation
  if (!data.location || data.location.trim().length === 0) {
    errors.location = 'Location is required';
  } else if (data.location.trim().length < 3) {
    errors.location = 'Location must be at least 3 characters long';
  }

  // Room type validation
  if (!data.roomType || data.roomType.trim().length === 0) {
    errors.roomType = 'Room type is required';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const validateEvent = (data: EventData): ValidationResult => {
  const errors: Record<string, string> = {};

  // Title validation
  if (!data.title || data.title.trim().length === 0) {
    errors.title = 'Title is required';
  } else if (data.title.trim().length < 3) {
    errors.title = 'Title must be at least 3 characters long';
  } else if (data.title.trim().length > 100) {
    errors.title = 'Title must be less than 100 characters';
  }

  // Description validation
  if (!data.description || data.description.trim().length === 0) {
    errors.description = 'Description is required';
  } else if (data.description.trim().length < 10) {
    errors.description = 'Description must be at least 10 characters long';
  } else if (data.description.trim().length > 1000) {
    errors.description = 'Description must be less than 1000 characters';
  }

  // Date validation
  if (!data.date || data.date.trim().length === 0) {
    errors.date = 'Date is required';
  } else {
    const eventDate = new Date(data.date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (isNaN(eventDate.getTime())) {
      errors.date = 'Please enter a valid date';
    } else if (eventDate < today) {
      errors.date = 'Event date cannot be in the past';
    }
  }

  // Time validation
  if (!data.time || data.time.trim().length === 0) {
    errors.time = 'Time is required';
  }

  // Location validation
  if (!data.location || data.location.trim().length === 0) {
    errors.location = 'Location is required';
  } else if (data.location.trim().length < 3) {
    errors.location = 'Location must be at least 3 characters long';
  }

  // Category validation
  if (!data.category || data.category.trim().length === 0) {
    errors.category = 'Category is required';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

// Utility function to format validation errors for display
export const formatValidationErrors = (errors: Record<string, string>): string[] => {
  return Object.values(errors);
};

// Utility function to get first validation error
export const getFirstValidationError = (errors: Record<string, string>): string | null => {
  const errorValues = Object.values(errors);
  return errorValues.length > 0 ? errorValues[0] : null;
};
