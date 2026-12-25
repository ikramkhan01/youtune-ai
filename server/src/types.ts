export type DurationPref = 'any' | 'short' | 'medium' | 'long';
export type ContentStyle = 'balanced' | 'educational' | 'entertainment';

export interface ScoringWeights {
  interest: number;
  similarity: number;
  creator: number;
  language: number;
  duration: number;
  feedback: number;
}

export const DEFAULT_WEIGHTS: ScoringWeights = {
  interest: 0.30,
  similarity: 0.20,
  creator: 0.15,
  language: 0.10,
  duration: 0.10,
  feedback: 0.15,
};

export interface UserPreferences {
  interests: string[];
  categories: string[];
  favoriteChannels: string[];
  languages: string[];
  durationPreference: DurationPref;
  dislikedTopics: string[];
  contentStyle: ContentStyle;
  weights?: Partial<ScoringWeights>;
  likedVideoIds?: string[];
  dislikedVideoIds?: string[];
  watchedVideoIds?: string[];
  savedVideoIds?: string[];
  likedTerms?: string[];
  searchHistory?: string[];
  blockedTopics?: string[];
}

export interface VideoItem {
  id: string;
  title: string;
  description: string;
  channelId: string;
  channelTitle: string;
  thumbnail: string;
  thumbnailHigh: string;
  publishedAt: string;
  durationSeconds: number | null;
  durationFormatted: string | null;
  viewCount: number | null;
  likeCount: number | null;
  commentCount: number | null;
  channelSubscribers?: number | null;
  language?: string | null;
  youtubeCategoryId?: string | null;
  tags?: string[];
  youtubeUrl: string;
  matchedCategory?: string;
}

export interface ScoreBreakdown {
  interest: number;
  similarity: number;
  creator: number;
  language: number;
  duration: number;
  feedback: number;
  total: number;
}

export interface ScoredVideo extends VideoItem {
  score: number;
  breakdown: ScoreBreakdown;
  reason: string;
  isHiddenGem?: boolean;
}

export interface ParsedQuery {
  raw: string;
  cleanQuery: string;
  matchedCategories: string[];
  intentTags: string[];
  inferredDuration?: DurationPref;
  keywords: string[];
}

export interface ChannelSummary {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  subscriberCount: number | null;
  customUrl?: string;
}

export interface FeedResponse {
  recommendedForYou: ScoredVideo[];
  basedOnInterests: ScoredVideo[];
  discoverSomethingNew: ScoredVideo[];
  hiddenGems: ScoredVideo[];
  trendingInCategories: ScoredVideo[];
  fromFavoriteCreators: ScoredVideo[];
  continueExploring: ScoredVideo[];
  quotaNote: string;
  cached: boolean;
}
