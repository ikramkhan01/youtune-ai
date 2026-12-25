import { describe, expect, it } from 'vitest';
import { parseNaturalLanguageQuery } from '../queryParser.js';
import { diversifyRank, normalizeWeights, rankVideos, scoreVideo } from '../recommender.js';
import { formatDuration, parseIsoDuration } from '../youtube.js';
import type { UserPreferences, VideoItem } from '../types.js';

const sampleVideo = (overrides: Partial<VideoItem> = {}): VideoItem => ({
  id: 'vid_1',
  title: 'The Lost Cities of Ancient Mesopotamia Explained',
  description: 'A deep dive documentary into ancient civilizations and hidden history.',
  channelId: 'ch_1',
  channelTitle: 'Atlas Mystery',
  thumbnail: 'https://i.ytimg.com/vi/vid_1/mqdefault.jpg',
  thumbnailHigh: 'https://i.ytimg.com/vi/vid_1/hqdefault.jpg',
  publishedAt: '2026-10-01T00:00:00Z',
  durationSeconds: 1320, // 22 min
  durationFormatted: '22:00',
  viewCount: 42000,
  likeCount: 3100,
  commentCount: 280,
  channelSubscribers: 65000,
  language: 'en',
  youtubeUrl: 'https://www.youtube.com/watch?v=vid_1',
  ...overrides,
});

const basePrefs: UserPreferences = {
  interests: ['History', 'Mystery'],
  categories: ['Documentaries'],
  favoriteChannels: ['Atlas Mystery'],
  languages: ['en'],
  durationPreference: 'long',
  dislikedTopics: ['prank'],
  contentStyle: 'educational',
};

describe('ISO duration helpers', () => {
  it('parses YouTube ISO 8601 durations accurately', () => {
    expect(parseIsoDuration('PT45S')).toBe(45);
    expect(parseIsoDuration('PT14M32S')).toBe(872);
    expect(parseIsoDuration('PT1H5M10S')).toBe(3910);
    expect(parseIsoDuration(undefined)).toBeNull();
  });

  it('formats durations cleanly', () => {
    expect(formatDuration(45)).toBe('0:45');
    expect(formatDuration(872)).toBe('14:32');
    expect(formatDuration(3910)).toBe('1:05:10');
    expect(formatDuration(null)).toBeNull();
  });
});

describe('Natural-language query parser', () => {
  it('extracts categories, intents, and clean search query from conversational prompt', () => {
    const q = parseNaturalLanguageQuery(
      'Recommend interesting videos about ancient civilizations, mysteries and lost cities and travel vlogs or documentaries on underworld like what happens in the city behind the scenes'
    );
    expect(q.matchedCategories).toContain('History');
    expect(q.matchedCategories).toContain('Mystery');
    expect(q.matchedCategories).toContain('Documentaries');
    expect(q.matchedCategories).toContain('Travel vlogs');
    expect(q.intentTags).toContain('documentary');
    expect(q.intentTags).toContain('behind-the-scenes');
    expect(q.cleanQuery).not.toContain('recommend');
    expect(q.cleanQuery.length).toBeGreaterThan(5);
  });

  it('infers duration preferences from text hints', () => {
    expect(parseNaturalLanguageQuery('short quick space facts').inferredDuration).toBe('short');
    expect(parseNaturalLanguageQuery('long deep dive into Roman history').inferredDuration).toBe('long');
  });
});

describe('Recommendation engine', () => {
  it('normalizes custom scoring weights to sum to 1', () => {
    const w = normalizeWeights({ interest: 60, similarity: 20, creator: 10, language: 5, duration: 5, feedback: 0 });
    const sum = w.interest + w.similarity + w.creator + w.language + w.duration + w.feedback;
    expect(sum).toBeCloseTo(1, 5);
    expect(w.interest).toBeCloseTo(0.6, 5);
  });

  it('scores matching hidden gem video higher than irrelevant viral video', () => {
    const gem = sampleVideo({ id: 'gem', viewCount: 25000, likeCount: 2200, channelSubscribers: 40000 });
    const viralIrrelevant = sampleVideo({
      id: 'viral',
      title: 'Crazy Mansion Tour Challenge!!',
      description: 'Spending 24 hours in a random house.',
      channelId: 'ch_big',
      channelTitle: 'MegaViral',
      viewCount: 50_000_000,
      likeCount: 1_000_000,
      channelSubscribers: 40_000_000,
      durationSeconds: 300,
      language: 'es',
    });

    const scoredGem = scoreVideo(gem, basePrefs);
    const scoredViral = scoreVideo(viralIrrelevant, basePrefs);
    expect(scoredGem.score).toBeGreaterThan(scoredViral.score);
    expect(scoredGem.isHiddenGem).toBe(true);
    expect(scoredGem.reason).toContain('Atlas Mystery');
  });

  it('excludes disliked topics, blocked topics, and disliked videos', () => {
    const items = [
      sampleVideo({ id: 'ok' }),
      sampleVideo({ id: 'prank_vid', title: 'Ancient Museum Prank Gone Wrong' }),
      sampleVideo({ id: 'blocked_vid', title: 'Crypto Trading Mystery' }),
      sampleVideo({ id: 'disliked_vid', title: 'Ancient Egypt History' }),
    ];
    const ranked = rankVideos(items, {
      ...basePrefs,
      blockedTopics: ['crypto'],
      dislikedVideoIds: ['disliked_vid'],
    });
    expect(ranked.map((r) => r.id)).toEqual(['ok']);
  });

  it('diversifies consecutive videos across channels', () => {
    const items = [
      scoreVideo(sampleVideo({ id: 'a1', channelId: 'ch_1' }), basePrefs),
      scoreVideo(sampleVideo({ id: 'a2', channelId: 'ch_1', title: 'Ancient Rome Secrets' }), basePrefs),
      scoreVideo(sampleVideo({ id: 'b1', channelId: 'ch_2', title: 'Space Black Holes Explained', matchedCategory: 'Space' }), basePrefs),
    ];
    const out = diversifyRank(items);
    expect(out[0].channelId).not.toBe(out[1].channelId);
  });
});
