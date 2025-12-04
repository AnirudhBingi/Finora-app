export type ChoreCategory =
  | 'general'
  | 'cleaning'
  | 'kitchen'
  | 'laundry'
  | 'bathroom'
  | 'trash'
  | 'maintenance'
  | 'pets'
  | 'plants'
  | 'shopping'
  | 'bedroom'
  | 'livingroom';

const CATEGORY_KEYWORDS: Record<ChoreCategory, string[]> = {
  general: [],
  cleaning: ['clean', 'wipe', 'dust', 'vacuum', 'mop', 'sweep', 'tidy'],
  kitchen: ['dish', 'dishes', 'sink', 'kitchen', 'cooktop', 'stove', 'fridge', 'microwave', 'counter'],
  laundry: ['laundry', 'clothes', 'wash', 'washer', 'dryer', 'fold', 'ironing'],
  bathroom: ['bathroom', 'toilet', 'restroom', 'shower', 'sink', 'mirror'],
  trash: ['trash', 'garbage', 'bin', 'recycle', 'recycling', 'compost', 'rubbish'],
  maintenance: ['fix', 'repair', 'maintenance', 'bulb', 'filter', 'leak', 'screw', 'replace'],
  pets: ['pet', 'litter', 'walk', 'dog', 'cat', 'feed'],
  plants: ['plant', 'water plants', 'watering', 'garden', 'gardening'],
  shopping: ['buy', 'shopping', 'groceries', 'market', 'store', 'supplies'],
  bedroom: ['bedroom', 'bed', 'sheets', 'blanket', 'pillow', 'make bed'],
  livingroom: ['living', 'sofa', 'couch', 'tv', 'table', 'carpet'],
};

export function detectChoreCategory(title?: string): ChoreCategory {
  if (!title) return 'general';
  const text = title.toLowerCase();

  // Score categories by keyword hits
  let best: { cat: ChoreCategory; score: number } = { cat: 'general', score: 0 };
  for (const [cat, words] of Object.entries(CATEGORY_KEYWORDS) as [ChoreCategory, string[]][]) {
    if (!words.length) continue;
    let score = 0;
    for (const w of words) {
      const re = new RegExp(`\\b${escapeRegex(w)}\\b`);
      if (re.test(text)) score += w.length >= 6 ? 2 : 1; // weight longer words
    }
    if (score > best.score) best = { cat, score };
  }
  return best.score > 0 ? best.cat : 'general';
}

function escapeRegex(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}


