import type {
  ChannelSummary,
  DiscoverResponse,
  DurationPref,
  FeedResponse,
  HealthResponse,
  ParsedQuery,
  ScoredVideo,
  UserPreferences,
  VideoItem,
} from '../types';

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '').replace(/\/$/, '');

export class ApiError extends Error {
  code: string;
  status: number;
  setupRequired: boolean;

  constructor(message: string, status: number, code = 'API_ERROR', setupRequired = false) {
    super(message);
    this.status = status;
    this.code = code;
    this.setupRequired = setupRequired;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let code = 'API_ERROR';
    let setupRequired = false;
    try {
      const body = (await res.json()) as { message?: string; error?: string; setupRequired?: boolean };
      if (body.message) message = body.message;
      if (body.error) code = body.error;
      if (body.setupRequired) setupRequired = true;
    } catch {
      // keep fallback
    }
    throw new ApiError(message, res.status, code, setupRequired);
  }

  return (await res.json()) as T;
}

export function fetchHealth(): Promise<HealthResponse> {
  return request<HealthResponse>('/api/health');
}

export interface SearchPayload {
  query: string;
  pageToken?: string;
  language?: string;
  duration?: DurationPref;
  uploadDate?: 'any' | 'today' | 'week' | 'month' | 'year';
  category?: string;
  channelId?: string;
  order?: 'relevance' | 'date' | 'viewCount' | 'rating';
  maxResults?: number;
  preferences?: UserPreferences;
}

export interface SearchResponse {
  items: ScoredVideo[];
  parsedQuery: ParsedQuery;
  nextPageToken: string | null;
  totalResults: number;
  cached: boolean;
}

export function searchVideos(payload: SearchPayload): Promise<SearchResponse> {
  return request<SearchResponse>('/api/search', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchHomeFeed(preferences: UserPreferences): Promise<FeedResponse> {
  return request<FeedResponse>('/api/feed', {
    method: 'POST',
    body: JSON.stringify({ preferences }),
  });
}

export function fetchDiscover(
  preferences: UserPreferences,
  discoveryMode: number,
  regionCode: string
): Promise<DiscoverResponse> {
  return request<DiscoverResponse>('/api/discover', {
    method: 'POST',
    body: JSON.stringify({ preferences, discoveryMode, regionCode }),
  });
}

export function fetchVideoDetails(id: string): Promise<{ video: VideoItem }> {
  return request<{ video: VideoItem }>(`/api/videos/${encodeURIComponent(id)}`);
}

export function searchChannelsApi(q: string): Promise<{ channels: ChannelSummary[] }> {
  return request<{ channels: ChannelSummary[] }>(`/api/channels/search?q=${encodeURIComponent(q)}`);
}
