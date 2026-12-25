export type TabId = 'home' | 'discover' | 'search' | 'watchlist' | 'profile';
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

export interface UserPreferences {
  interests: string[];
  categories: string[];
  favoriteChannels: string[];
  languages: string[];
  durationPreference: DurationPref;
  dislikedTopics: string[];
  blockedTopics: string[];
  contentStyle: ContentStyle;
  weights: ScoringWeights;
  likedVideoIds: string[];
  dislikedVideoIds: string[];
  watchedVideoIds: string[];
  savedVideoIds: string[];
  likedTerms: string[];
  searchHistory: string[];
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
  matchedCategory?: string;
  youtubeUrl: string;
}

export interface ScoredVideo extends VideoItem {
  score: number;
  breakdown: ScoreBreakdown;
  reason: string;
  isHiddenGem?: boolean;
}

export interface SavedVideo extends VideoItem {
  savedAt: string;
  watched: boolean;
  topic?: string;
}

export interface Playlist {
  id: string;
  name: string;
  topic?: string;
  videoIds: string[];
  createdAt: string;
}

export interface RecentItem {
  id: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  youtubeUrl: string;
  viewedAt: string;
}

export interface LocalUserState {
  onboardingCompleted: boolean;
  displayName: string;
  darkMode: boolean;
  preferences: UserPreferences;
  savedVideos: SavedVideo[];
  playlists: Playlist[];
  recentlyViewed: RecentItem[];
}

export interface ParsedQuery {
  raw: string;
  cleanQuery: string;
  matchedCategories: string[];
  intentTags: string[];
  inferredDuration?: DurationPref;
  keywords: string[];
}

export interface HealthResponse {
  ok: boolean;
  service: string;
  youtubeConfigured: boolean;
  setupRequired: boolean;
  cacheTtlMinutes: number;
  officialApi: string;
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

export interface DiscoverResponse {
  discoveryMode: number;
  exploredTopics: string[];
  unexpected: ScoredVideo[];
  underratedCreators: ScoredVideo[];
  fromDifferentCountries: ScoredVideo[];
  recentlyPublished: ScoredVideo[];
}

export interface ChannelSummary {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  subscriberCount: number | null;
  customUrl?: string;
}
