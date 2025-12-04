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
// Enhanced to use both title and description for better accuracy
export const detectMarketplaceCategory = (title: string, description?: string): string => {
  try {
    const titleText = title || '';
    const descText = description || '';
    const combinedText = `${titleText} ${descText}`.toLowerCase().trim();
    
    if (combinedText.length === 0) {
      return 'other';
    }
  
  // Furniture patterns (enhanced with more keywords)
  if (
    combinedText.includes('chair') ||
    combinedText.includes('table') ||
    combinedText.includes('sofa') ||
    combinedText.includes('couch') ||
    combinedText.includes('bed') ||
    combinedText.includes('desk') ||
    combinedText.includes('dresser') ||
    combinedText.includes('cabinet') ||
    combinedText.includes('shelf') ||
    combinedText.includes('shelves') ||
    combinedText.includes('furniture') ||
    combinedText.includes('wardrobe') ||
    combinedText.includes('bookshelf') ||
    combinedText.includes('ottoman') ||
    combinedText.includes('recliner') ||
    combinedText.includes('dining') ||
    combinedText.includes('coffee table') ||
    combinedText.includes('end table') ||
    combinedText.includes('nightstand') ||
    combinedText.includes('bunk bed') ||
    combinedText.includes('mattress') ||
    combinedText.includes('ikea')
  ) {
    return 'furniture';
  }
  
  // Electronics patterns (enhanced)
  if (
    combinedText.includes('phone') ||
    combinedText.includes('iphone') ||
    combinedText.includes('android') ||
    combinedText.includes('laptop') ||
    combinedText.includes('computer') ||
    combinedText.includes('pc') ||
    combinedText.includes('macbook') ||
    combinedText.includes('tablet') ||
    combinedText.includes('ipad') ||
    combinedText.includes('headphone') ||
    combinedText.includes('earbud') ||
    combinedText.includes('airpod') ||
    combinedText.includes('speaker') ||
    combinedText.includes('camera') ||
    combinedText.includes('tv') ||
    combinedText.includes('television') ||
    combinedText.includes('monitor') ||
    combinedText.includes('screen') ||
    combinedText.includes('electronic') ||
    combinedText.includes('gadget') ||
    combinedText.includes('device') ||
    combinedText.includes('console') ||
    combinedText.includes('playstation') ||
    combinedText.includes('xbox') ||
    combinedText.includes('nintendo') ||
    combinedText.includes('keyboard') ||
    combinedText.includes('mouse') ||
    combinedText.includes('charger') ||
    combinedText.includes('cable')
  ) {
    return 'electronics';
  }
  
  // Kitchen patterns (enhanced)
  if (
    combinedText.includes('kitchen') ||
    combinedText.includes('cookware') ||
    combinedText.includes('pan') ||
    combinedText.includes('pot') ||
    combinedText.includes('utensil') ||
    combinedText.includes('appliance') ||
    combinedText.includes('microwave') ||
    combinedText.includes('toaster') ||
    combinedText.includes('blender') ||
    combinedText.includes('coffee') ||
    combinedText.includes('kettle') ||
    combinedText.includes('mixer') ||
    combinedText.includes('oven') ||
    combinedText.includes('stove') ||
    combinedText.includes('refrigerator') ||
    combinedText.includes('fridge') ||
    combinedText.includes('dishwasher') ||
    combinedText.includes('cutting board') ||
    combinedText.includes('knife') ||
    combinedText.includes('plate') ||
    combinedText.includes('bowl') ||
    combinedText.includes('cup') ||
    combinedText.includes('mug')
  ) {
    return 'kitchen';
  }
  
  // Bedding patterns (enhanced)
  if (
    combinedText.includes('bedding') ||
    combinedText.includes('sheet') ||
    combinedText.includes('pillow') ||
    combinedText.includes('blanket') ||
    combinedText.includes('comforter') ||
    combinedText.includes('duvet') ||
    combinedText.includes('mattress') ||
    combinedText.includes('towel') ||
    combinedText.includes('linen') ||
    combinedText.includes('quilt') ||
    combinedText.includes('bedspread') ||
    combinedText.includes('curtain') ||
    combinedText.includes('drapes')
  ) {
    return 'bedding';
  }
  
  // Decor patterns (enhanced)
  if (
    combinedText.includes('decor') ||
    combinedText.includes('decoration') ||
    combinedText.includes('art') ||
    combinedText.includes('painting') ||
    combinedText.includes('poster') ||
    combinedText.includes('frame') ||
    combinedText.includes('picture frame') ||
    combinedText.includes('plant') ||
    combinedText.includes('vase') ||
    combinedText.includes('lamp') ||
    combinedText.includes('candle') ||
    combinedText.includes('ornament') ||
    combinedText.includes('mirror') ||
    combinedText.includes('rug') ||
    combinedText.includes('carpet') ||
    combinedText.includes('wall art') ||
    combinedText.includes('sculpture') ||
    combinedText.includes('figurine')
  ) {
    return 'decor';
  }
  
  // Clothing patterns (new category)
  if (
    combinedText.includes('shirt') ||
    combinedText.includes('pants') ||
    combinedText.includes('jeans') ||
    combinedText.includes('dress') ||
    combinedText.includes('jacket') ||
    combinedText.includes('coat') ||
    combinedText.includes('shoes') ||
    combinedText.includes('sneakers') ||
    combinedText.includes('boots') ||
    combinedText.includes('clothing') ||
    combinedText.includes('clothes') ||
    combinedText.includes('apparel') ||
    combinedText.includes('hoodie') ||
    combinedText.includes('sweater') ||
    combinedText.includes('t-shirt') ||
    combinedText.includes('tshirt')
  ) {
    return 'clothing';
  }
  
  // Books patterns (new category)
  if (
    combinedText.includes('book') ||
    combinedText.includes('textbook') ||
    combinedText.includes('novel') ||
    combinedText.includes('magazine') ||
    combinedText.includes('comic') ||
    combinedText.includes('manga') ||
    combinedText.includes('dictionary') ||
    combinedText.includes('manual') ||
    combinedText.includes('guide')
  ) {
    return 'books';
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
