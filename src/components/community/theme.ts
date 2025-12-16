export type CommunityContentType = 'post' | 'marketplace' | 'room' | 'roommate' | 'event';

type ThemeVariant = {
  accent: string;
  heroGradient: [string, string];
  imageOverlay: [string, string];
  softFill: string;
  softBorder: string;
  softText: string;
  badgeBackground: string;
  badgeText: string;
};

type ThemeSet = {
  light: ThemeVariant;
  dark: ThemeVariant;
};

const COMMUNITY_THEMES: Record<CommunityContentType, ThemeSet> = {
  post: {
    light: {
      accent: '#14B8A6',
      heroGradient: ['#ECFDF5', '#D1FAE5'],
      imageOverlay: ['rgba(20,184,166,0.08)', 'rgba(13,148,136,0.42)'],
      softFill: '#CCFBEF',
      softBorder: '#99F6E4',
      softText: '#0F172A',
      badgeBackground: '#99F6E4',
      badgeText: '#065F46',
    },
    dark: {
      accent: '#34D399',
      heroGradient: ['#052E16', '#064E3B'],
      imageOverlay: ['rgba(15,118,110,0.4)', 'rgba(2,44,34,0.75)'],
      softFill: 'rgba(15,118,110,0.36)',
      softBorder: 'rgba(52,211,153,0.35)',
      softText: '#F0FDF4',
      badgeBackground: 'rgba(15,118,110,0.55)',
      badgeText: '#34D399',
    },
  },
  marketplace: {
    light: {
      accent: '#F59E0B',
      heroGradient: ['#FFF7ED', '#FFE8C7'],
      imageOverlay: ['rgba(251,191,36,0.07)', 'rgba(217,119,6,0.35)'],
      softFill: '#FDE68A',
      softBorder: '#FBBF24',
      softText: '#7C2D12',
      badgeBackground: '#FDE68A',
      badgeText: '#92400E',
    },
    dark: {
      accent: '#FBBF24',
      heroGradient: ['#3B1D01', '#512705'],
      imageOverlay: ['rgba(146,64,14,0.45)', 'rgba(120,53,15,0.7)'],
      softFill: 'rgba(120,53,15,0.45)',
      softBorder: 'rgba(251,191,36,0.32)',
      softText: '#FEF3C7',
      badgeBackground: 'rgba(146,64,14,0.55)',
      badgeText: '#FBBF24',
    },
  },
  room: {
    light: {
      accent: '#8B5CF6',
      heroGradient: ['#F5F3FF', '#EDE9FE'],
      imageOverlay: ['rgba(139,92,246,0.08)', 'rgba(109,76,217,0.34)'],
      softFill: '#DDD6FE',
      softBorder: '#C4B5FD',
      softText: '#312E81',
      badgeBackground: '#DDD6FE',
      badgeText: '#4338CA',
    },
    dark: {
      accent: '#A78BFA',
      heroGradient: ['#271852', '#3C1D6B'],
      imageOverlay: ['rgba(124,77,255,0.45)', 'rgba(88,28,135,0.72)'],
      softFill: 'rgba(88,28,135,0.45)',
      softBorder: 'rgba(167,139,250,0.35)',
      softText: '#F5F3FF',
      badgeBackground: 'rgba(76,29,149,0.55)',
      badgeText: '#C4B5FD',
    },
  },
  roommate: {
    light: {
      accent: '#F472B6',
      heroGradient: ['#FDF2F8', '#FCE7F3'],
      imageOverlay: ['rgba(244,114,182,0.07)', 'rgba(219,39,119,0.32)'],
      softFill: '#FBCFE8',
      softBorder: '#F472B6',
      softText: '#831843',
      badgeBackground: '#FBCFE8',
      badgeText: '#9D174D',
    },
    dark: {
      accent: '#F472B6',
      heroGradient: ['#3A0B2E', '#500724'],
      imageOverlay: ['rgba(219,39,119,0.45)', 'rgba(190,24,93,0.7)'],
      softFill: 'rgba(190,24,93,0.45)',
      softBorder: 'rgba(244,114,182,0.35)',
      softText: '#FDF2F8',
      badgeBackground: 'rgba(190,24,93,0.55)',
      badgeText: '#F9A8D4',
    },
  },
  event: {
    light: {
      accent: '#38BDF8',
      heroGradient: ['#F0F9FF', '#E0F2FE'],
      imageOverlay: ['rgba(56,189,248,0.07)', 'rgba(37,99,235,0.32)'],
      softFill: '#BAE6FD',
      softBorder: '#38BDF8',
      softText: '#0C4A6E',
      badgeBackground: '#BAE6FD',
      badgeText: '#075985',
    },
    dark: {
      accent: '#38BDF8',
      heroGradient: ['#0B1E3A', '#0A2641'],
      imageOverlay: ['rgba(37,99,235,0.45)', 'rgba(12,74,110,0.7)'],
      softFill: 'rgba(12,74,110,0.45)',
      softBorder: 'rgba(56,189,248,0.35)',
      softText: '#E0F2FE',
      badgeBackground: 'rgba(12,74,110,0.55)',
      badgeText: '#38BDF8',
    },
  },
};

const COMMUNITY_TYPES: CommunityContentType[] = ['post', 'marketplace', 'room', 'roommate', 'event'];

const DEFAULT_TYPE: CommunityContentType = 'post';

export const appendAlpha = (hex: string, alpha: string) => {
  if (!hex || typeof hex !== 'string') {
    return hex;
  }
  return hex.startsWith('#') ? `${hex}${alpha}` : hex;
};

function normalizeType(type: string): CommunityContentType {
  if (COMMUNITY_TYPES.includes(type as CommunityContentType)) {
    return type as CommunityContentType;
  }
  return DEFAULT_TYPE;
}

export const getFeedTypeTheme = (type: string, isDark: boolean): ThemeVariant => {
  const normalized = normalizeType(type);
  return COMMUNITY_THEMES[normalized][isDark ? 'dark' : 'light'];
};

export const getStoryTheme = (type: string, isDark: boolean) => {
  const variant = getFeedTypeTheme(type, isDark);
  return {
    accent: variant.accent,
    cardGradient: variant.heroGradient,
    metadataBackground: variant.softFill,
    metadataText: variant.softText,
    badgeBackground: variant.badgeBackground,
    badgeText: variant.badgeText,
  };
};

export const STORY_ACCENT = (type: string) => getFeedTypeTheme(type, false).accent;

export type StoryTheme = ReturnType<typeof getStoryTheme>;


