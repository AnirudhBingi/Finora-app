// Smart category detection based on title content
export const detectCategoryFromTitle = (title: string): string => {
  try {
    if (!title || typeof title !== 'string') {
      return 'general';
    }
    
    const lowerTitle = title.toLowerCase().trim();
    
    if (lowerTitle.length === 0) {
      return 'general';
    }
  
  // Question patterns
  if (
    lowerTitle.includes('?') ||
    lowerTitle.includes('how') ||
    lowerTitle.includes('what') ||
    lowerTitle.includes('where') ||
    lowerTitle.includes('when') ||
    lowerTitle.includes('why') ||
    lowerTitle.includes('who') ||
    lowerTitle.includes('can') ||
    lowerTitle.includes('should') ||
    lowerTitle.includes('would') ||
    lowerTitle.includes('is') ||
    lowerTitle.includes('are') ||
    lowerTitle.includes('do') ||
    lowerTitle.includes('does') ||
    lowerTitle.includes('help') ||
    lowerTitle.includes('advice') ||
    lowerTitle.includes('recommendation')
  ) {
    return 'question';
  }
  
  // Event patterns
  if (
    lowerTitle.includes('event') ||
    lowerTitle.includes('meetup') ||
    lowerTitle.includes('gathering') ||
    lowerTitle.includes('party') ||
    lowerTitle.includes('workshop') ||
    lowerTitle.includes('seminar') ||
    lowerTitle.includes('conference') ||
    lowerTitle.includes('celebration') ||
    lowerTitle.includes('festival') ||
    lowerTitle.includes('tournament') ||
    lowerTitle.includes('competition')
  ) {
    return 'event';
  }
  
  // Announcement patterns
  if (
    lowerTitle.includes('announcement') ||
    lowerTitle.includes('important') ||
    lowerTitle.includes('urgent') ||
    lowerTitle.includes('notice') ||
    lowerTitle.includes('update') ||
    lowerTitle.includes('news') ||
    lowerTitle.includes('breaking') ||
    lowerTitle.includes('alert') ||
    lowerTitle.includes('warning') ||
    lowerTitle.includes('reminder') ||
    lowerTitle.includes('deadline')
  ) {
    return 'announcement';
  }
  
  // Help patterns
  if (
    lowerTitle.includes('help') ||
    lowerTitle.includes('support') ||
    lowerTitle.includes('assistance') ||
    lowerTitle.includes('volunteer') ||
    lowerTitle.includes('offer') ||
    lowerTitle.includes('available') ||
    lowerTitle.includes('service') ||
    lowerTitle.includes('tutoring') ||
    lowerTitle.includes('mentoring') ||
    lowerTitle.includes('guidance')
  ) {
    return 'help';
  }
  
    // Default to general if no patterns match
    return 'general';
  } catch (error) {
    // Return general category on any error
    return 'general';
  }
};

// Smart category detection for marketplace items
export const detectMarketplaceCategory = (title: string): string => {
  try {
    if (!title || typeof title !== 'string') {
      return 'other';
    }
    
    const lowerTitle = title.toLowerCase().trim();
    
    if (lowerTitle.length === 0) {
      return 'other';
    }
  
  // Furniture patterns
  if (
    lowerTitle.includes('chair') ||
    lowerTitle.includes('table') ||
    lowerTitle.includes('sofa') ||
    lowerTitle.includes('couch') ||
    lowerTitle.includes('bed') ||
    lowerTitle.includes('desk') ||
    lowerTitle.includes('dresser') ||
    lowerTitle.includes('cabinet') ||
    lowerTitle.includes('shelf') ||
    lowerTitle.includes('furniture')
  ) {
    return 'furniture';
  }
  
  // Electronics patterns
  if (
    lowerTitle.includes('phone') ||
    lowerTitle.includes('laptop') ||
    lowerTitle.includes('computer') ||
    lowerTitle.includes('tablet') ||
    lowerTitle.includes('headphone') ||
    lowerTitle.includes('speaker') ||
    lowerTitle.includes('camera') ||
    lowerTitle.includes('tv') ||
    lowerTitle.includes('monitor') ||
    lowerTitle.includes('electronic') ||
    lowerTitle.includes('gadget')
  ) {
    return 'electronics';
  }
  
  // Kitchen patterns
  if (
    lowerTitle.includes('kitchen') ||
    lowerTitle.includes('cookware') ||
    lowerTitle.includes('pan') ||
    lowerTitle.includes('pot') ||
    lowerTitle.includes('utensil') ||
    lowerTitle.includes('appliance') ||
    lowerTitle.includes('microwave') ||
    lowerTitle.includes('toaster') ||
    lowerTitle.includes('blender') ||
    lowerTitle.includes('coffee')
  ) {
    return 'kitchen';
  }
  
  // Bedding patterns
  if (
    lowerTitle.includes('bedding') ||
    lowerTitle.includes('sheet') ||
    lowerTitle.includes('pillow') ||
    lowerTitle.includes('blanket') ||
    lowerTitle.includes('comforter') ||
    lowerTitle.includes('mattress') ||
    lowerTitle.includes('towel') ||
    lowerTitle.includes('linen')
  ) {
    return 'bedding';
  }
  
  // Decor patterns
  if (
    lowerTitle.includes('decor') ||
    lowerTitle.includes('art') ||
    lowerTitle.includes('painting') ||
    lowerTitle.includes('poster') ||
    lowerTitle.includes('frame') ||
    lowerTitle.includes('plant') ||
    lowerTitle.includes('vase') ||
    lowerTitle.includes('lamp') ||
    lowerTitle.includes('candle') ||
    lowerTitle.includes('ornament')
  ) {
    return 'decor';
  }
  
  // Default to other
  return 'other';
  } catch (error) {
    return 'other'; // Return default category on any error
  }
};

// Smart category detection for room types
export const detectRoomType = (title: string): string => {
  const lowerTitle = title.toLowerCase();
  
  if (
    lowerTitle.includes('shared') ||
    lowerTitle.includes('roommate') ||
    lowerTitle.includes('together') ||
    lowerTitle.includes('split')
  ) {
    return 'shared';
  }
  
  return 'private';
};

// Smart category detection for event types
export const detectEventType = (title: string): string => {
  const lowerTitle = title.toLowerCase();
  
  // Study group patterns
  if (
    lowerTitle.includes('study') ||
    lowerTitle.includes('group') ||
    lowerTitle.includes('academic') ||
    lowerTitle.includes('learning') ||
    lowerTitle.includes('class') ||
    lowerTitle.includes('tutorial')
  ) {
    return 'study_group';
  }
  
  // Workshop patterns
  if (
    lowerTitle.includes('workshop') ||
    lowerTitle.includes('training') ||
    lowerTitle.includes('skill') ||
    lowerTitle.includes('tutorial') ||
    lowerTitle.includes('lesson') ||
    lowerTitle.includes('course')
  ) {
    return 'workshop';
  }
  
  // Social patterns
  if (
    lowerTitle.includes('social') ||
    lowerTitle.includes('party') ||
    lowerTitle.includes('gathering') ||
    lowerTitle.includes('meetup') ||
    lowerTitle.includes('hangout') ||
    lowerTitle.includes('fun')
  ) {
    return 'social';
  }
  
  // Meetup patterns
  if (
    lowerTitle.includes('meetup') ||
    lowerTitle.includes('networking') ||
    lowerTitle.includes('community') ||
    lowerTitle.includes('connect') ||
    lowerTitle.includes('discussion')
  ) {
    return 'meetup';
  }
  
  return 'other';
};
