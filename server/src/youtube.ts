import { config, hasYouTubeKey } from './config.js';
import type { ChannelSummary, DurationPref, VideoItem } from './types.js';

const YT_BASE = 'https://www.googleapis.com/youtube/v3';

export class ApiKeyMissingError extends Error {
  readonly code = 'YOUTUBE_API_KEY_MISSING';
  readonly status = 503;
  constructor() {
    super('YouTube Data API v3 key is not configured on the server.');
  }
}

export class YouTubeApiError extends Error {
  readonly code: string;
  readonly status: number;
  constructor(message: string, status = 502, code = 'YOUTUBE_API_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Lightweight TTL cache to preserve YouTube's 10,000-unit daily quota
interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}
const cache = new Map<string, CacheEntry<unknown>>();
const MAX_CACHE_ENTRIES = 250;

function getCache<T>(key: string): T | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    cache.delete(key);
    return null;
  }
  return hit.value as T;
}

function setCache<T>(key: string, value: T): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + config.cacheTtlMs });
}

export function parseIsoDuration(iso?: string): number | null {
  if (!iso) return null;
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return null;
  const h = Number(match[1] || 0);
  const m = Number(match[2] || 0);
  const s = Number(match[3] || 0);
  return h * 3600 + m * 60 + s;
}

export function formatDuration(seconds: number | null): string | null {
  if (seconds === null || seconds < 0) return null;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

async function ytFetch<T>(path: string, params: Record<string, string>): Promise<T> {
  if (!hasYouTubeKey()) throw new ApiKeyMissingError();

  const url = new URL(`${YT_BASE}/${path}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') url.searchParams.set(k, v);
  }
  url.searchParams.set('key', config.youtubeApiKey);

  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    let reason = `YouTube API returned HTTP ${res.status}`;
    let code = 'YOUTUBE_API_ERROR';
    try {
      const body = (await res.json()) as { error?: { message?: string; errors?: Array<{ reason?: string }> } };
      if (body.error?.message) reason = body.error.message;
      const apiReason = body.error?.errors?.[0]?.reason;
      if (apiReason === 'quotaExceeded') code = 'YOUTUBE_QUOTA_EXCEEDED';
      if (apiReason === 'keyInvalid' || apiReason === 'forbidden') code = 'YOUTUBE_KEY_INVALID';
    } catch {
      // Keep default error message
    }
    throw new YouTubeApiError(reason, res.status === 403 ? 429 : 502, code);
  }

  return (await res.json()) as T;
}

export interface SearchOptions {
  q: string;
  maxResults?: number;
  pageToken?: string;
  language?: string;
  duration?: DurationPref;
  publishedAfter?: string;
  order?: 'relevance' | 'date' | 'viewCount' | 'rating';
  channelId?: string;
  regionCode?: string;
}

interface SearchApiItem {
  id: { videoId?: string; channelId?: string };
  snippet: {
    title: string;
    description: string;
    channelId: string;
    channelTitle: string;
    publishedAt: string;
    thumbnails?: Record<string, { url?: string }>;
  };
}

interface VideoApiItem {
  id: string;
  snippet: {
    title: string;
    description: string;
    channelId: string;
    channelTitle: string;
    publishedAt: string;
    defaultLanguage?: string;
    defaultAudioLanguage?: string;
    categoryId?: string;
    tags?: string[];
    thumbnails?: Record<string, { url?: string }>;
  };
  contentDetails?: { duration?: string };
  statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
}

interface ChannelApiItem {
  id: string;
  snippet: {
    title: string;
    description: string;
    customUrl?: string;
    thumbnails?: Record<string, { url?: string }>;
  };
  statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean };
}

function mapVideo(v: VideoApiItem, subMap?: Map<string, number | null>): VideoItem {
  const dur = parseIsoDuration(v.contentDetails?.duration);
  const thumbs = v.snippet.thumbnails || {};
  return {
    id: v.id,
    title: v.snippet.title,
    description: v.snippet.description || '',
    channelId: v.snippet.channelId,
    channelTitle: v.snippet.channelTitle,
    thumbnail: thumbs.medium?.url || thumbs.high?.url || thumbs.default?.url || '',
    thumbnailHigh: thumbs.high?.url || thumbs.standard?.url || thumbs.medium?.url || '',
    publishedAt: v.snippet.publishedAt,
    durationSeconds: dur,
    durationFormatted: formatDuration(dur),
    viewCount: v.statistics?.viewCount ? Number(v.statistics.viewCount) : null,
    likeCount: v.statistics?.likeCount ? Number(v.statistics.likeCount) : null,
    commentCount: v.statistics?.commentCount ? Number(v.statistics.commentCount) : null,
    channelSubscribers: subMap?.get(v.snippet.channelId) ?? null,
    language: v.snippet.defaultAudioLanguage || v.snippet.defaultLanguage || null,
    youtubeCategoryId: v.snippet.categoryId || null,
    tags: v.snippet.tags?.slice(0, 10) || [],
    youtubeUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}`,
  };
}

export async function fetchVideosByIds(ids: string[]): Promise<VideoItem[]> {
  if (!ids.length) return [];
  const uniqueIds = Array.from(new Set(ids)).slice(0, 50);
  const cacheKey = `videos:${uniqueIds.join(',')}`;
  const cached = getCache<VideoItem[]>(cacheKey);
  if (cached) return cached;

  const data = await ytFetch<{ items?: VideoApiItem[] }>('videos', {
    part: 'snippet,contentDetails,statistics',
    id: uniqueIds.join(','),
  });

  const rawItems = data.items || [];
  const channelIds = Array.from(new Set(rawItems.map((i) => i.snippet.channelId))).slice(0, 50);
  const subMap = new Map<string, number | null>();

  if (channelIds.length > 0) {
    try {
      const chData = await ytFetch<{ items?: ChannelApiItem[] }>('channels', {
        part: 'statistics',
        id: channelIds.join(','),
      });
      for (const ch of chData.items || []) {
        subMap.set(
          ch.id,
          ch.statistics?.hiddenSubscriberCount || !ch.statistics?.subscriberCount
            ? null
            : Number(ch.statistics.subscriberCount)
        );
      }
    } catch {
      // Non-fatal: still return video details without subscriber counts
    }
  }

  const mapped = rawItems.map((v) => mapVideo(v, subMap));
  setCache(cacheKey, mapped);
  return mapped;
}

export async function searchYouTubeVideos(opts: SearchOptions): Promise<{
  items: VideoItem[];
  nextPageToken: string | null;
  totalResults: number;
  cached: boolean;
}> {
  const params: Record<string, string> = {
    part: 'snippet',
    type: 'video',
    safeSearch: 'moderate',
    q: opts.q,
    maxResults: String(Math.min(25, Math.max(1, opts.maxResults ?? 12))),
    order: opts.order || 'relevance',
  };
  if (opts.pageToken) params.pageToken = opts.pageToken;
  if (opts.language && opts.language !== 'any') params.relevanceLanguage = opts.language;
  if (opts.duration && opts.duration !== 'any') params.videoDuration = opts.duration;
  if (opts.publishedAfter) params.publishedAfter = opts.publishedAfter;
  if (opts.channelId) params.channelId = opts.channelId;
  if (opts.regionCode) params.regionCode = opts.regionCode;

  const cacheKey = `search:${JSON.stringify(params)}`;
  const cached = getCache<{ items: VideoItem[]; nextPageToken: string | null; totalResults: number }>(cacheKey);
  if (cached) return { ...cached, cached: true };

  const searchData = await ytFetch<{
    items?: SearchApiItem[];
    nextPageToken?: string;
    pageInfo?: { totalResults?: number };
  }>('search', params);

  const ids = (searchData.items || [])
    .map((item) => item.id?.videoId)
    .filter((id): id is string => Boolean(id));

  const enriched = await fetchVideosByIds(ids);
  // Preserve search order
  const orderMap = new Map(enriched.map((v) => [v.id, v]));
  const items = ids.map((id) => orderMap.get(id)).filter((v): v is VideoItem => Boolean(v));

  const result = {
    items,
    nextPageToken: searchData.nextPageToken || null,
    totalResults: searchData.pageInfo?.totalResults || items.length,
  };
  setCache(cacheKey, result);
  return { ...result, cached: false };
}

export async function searchChannels(query: string): Promise<ChannelSummary[]> {
  const cacheKey = `channels:${query.toLowerCase().trim()}`;
  const cached = getCache<ChannelSummary[]>(cacheKey);
  if (cached) return cached;

  const data = await ytFetch<{ items?: SearchApiItem[] }>('search', {
    part: 'snippet',
    type: 'channel',
    q: query,
    maxResults: '8',
  });

  const ids = (data.items || []).map((i) => i.id?.channelId).filter((id): id is string => Boolean(id));
  if (!ids.length) return [];

  const details = await ytFetch<{ items?: ChannelApiItem[] }>('channels', {
    part: 'snippet,statistics',
    id: ids.join(','),
  });

  const result: ChannelSummary[] = (details.items || []).map((ch) => ({
    id: ch.id,
    title: ch.snippet.title,
    description: ch.snippet.description || '',
    thumbnail: ch.snippet.thumbnails?.default?.url || ch.snippet.thumbnails?.medium?.url || '',
    customUrl: ch.snippet.customUrl,
    subscriberCount:
      ch.statistics?.hiddenSubscriberCount || !ch.statistics?.subscriberCount
        ? null
        : Number(ch.statistics.subscriberCount),
  }));

  setCache(cacheKey, result);
  return result;
}
