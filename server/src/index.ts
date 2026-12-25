import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { z } from 'zod';
import { config, hasYouTubeKey } from './config.js';
import { CATEGORY_KEYWORDS, parseNaturalLanguageQuery } from './queryParser.js';
import { rankVideos } from './recommender.js';
import type { FeedResponse, UserPreferences } from './types.js';
import {
  ApiKeyMissingError,
  fetchVideosByIds,
  searchChannels,
  searchYouTubeVideos,
  YouTubeApiError,
} from './youtube.js';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || config.allowedOrigins.includes(origin) || origin.startsWith('http://localhost:')) {
        cb(null, true);
      } else {
        cb(new Error('Not allowed by CORS'));
      }
    },
  })
);
app.use(express.json({ limit: '256kb' }));
app.use(
  '/api',
  rateLimit({
    windowMs: 60 * 1000,
    limit: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'RATE_LIMITED', message: 'Too many requests. Please pause for a moment.' },
  })
);

const preferencesSchema = z.object({
  interests: z.array(z.string().max(60)).max(25).default([]),
  categories: z.array(z.string().max(60)).max(25).default([]),
  favoriteChannels: z.array(z.string().max(80)).max(30).default([]),
  languages: z.array(z.string().max(15)).max(10).default([]),
  durationPreference: z.enum(['any', 'short', 'medium', 'long']).default('any'),
  dislikedTopics: z.array(z.string().max(60)).max(30).default([]),
  contentStyle: z.enum(['balanced', 'educational', 'entertainment']).default('balanced'),
  weights: z
    .object({
      interest: z.number().min(0).max(100).optional(),
      similarity: z.number().min(0).max(100).optional(),
      creator: z.number().min(0).max(100).optional(),
      language: z.number().min(0).max(100).optional(),
      duration: z.number().min(0).max(100).optional(),
      feedback: z.number().min(0).max(100).optional(),
    })
    .optional(),
  likedVideoIds: z.array(z.string().max(32)).max(200).optional(),
  dislikedVideoIds: z.array(z.string().max(32)).max(200).optional(),
  watchedVideoIds: z.array(z.string().max(32)).max(300).optional(),
  savedVideoIds: z.array(z.string().max(32)).max(300).optional(),
  likedTerms: z.array(z.string().max(50)).max(100).optional(),
  searchHistory: z.array(z.string().max(200)).max(50).optional(),
  blockedTopics: z.array(z.string().max(60)).max(50).optional(),
});

const searchBodySchema = z.object({
  query: z.string().trim().min(1).max(400),
  pageToken: z.string().max(200).optional(),
  language: z.string().max(15).optional(),
  duration: z.enum(['any', 'short', 'medium', 'long']).optional(),
  uploadDate: z.enum(['any', 'today', 'week', 'month', 'year']).optional(),
  category: z.string().max(60).optional(),
  channelId: z.string().max(64).optional(),
  order: z.enum(['relevance', 'date', 'viewCount', 'rating']).optional(),
  maxResults: z.number().int().min(1).max(25).optional(),
  preferences: preferencesSchema.optional(),
});

function uploadDateToIso(uploadDate?: string): string | undefined {
  const now = Date.now();
  const day = 86_400_000;
  switch (uploadDate) {
    case 'today': return new Date(now - day).toISOString();
    case 'week': return new Date(now - 7 * day).toISOString();
    case 'month': return new Date(now - 30 * day).toISOString();
    case 'year': return new Date(now - 365 * day).toISOString();
    default: return undefined;
  }
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'youtune-ai-server',
    youtubeConfigured: hasYouTubeKey(),
    setupRequired: !hasYouTubeKey(),
    cacheTtlMinutes: Math.round(config.cacheTtlMs / 60_000),
    officialApi: 'YouTube Data API v3',
  });
});

app.post('/api/search', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = searchBodySchema.parse(req.body);
    const nl = parseNaturalLanguageQuery(parsed.query);

    const effectiveQuery =
      parsed.category && parsed.category !== 'all'
        ? `${nl.cleanQuery} ${parsed.category}`
        : nl.cleanQuery;

    const effectiveDuration =
      parsed.duration && parsed.duration !== 'any'
        ? parsed.duration
        : nl.inferredDuration || 'any';

    const data = await searchYouTubeVideos({
      q: effectiveQuery,
      pageToken: parsed.pageToken,
      language: parsed.language && parsed.language !== 'any' ? parsed.language : undefined,
      duration: effectiveDuration,
      publishedAfter: uploadDateToIso(parsed.uploadDate),
      channelId: parsed.channelId || undefined,
      order: parsed.order || 'relevance',
      maxResults: parsed.maxResults ?? 12,
    });

    const prefs: UserPreferences = parsed.preferences || {
      interests: [],
      categories: [],
      favoriteChannels: [],
      languages: parsed.language && parsed.language !== 'any' ? [parsed.language] : [],
      durationPreference: effectiveDuration,
      dislikedTopics: [],
      contentStyle: 'balanced',
    };

    const items = rankVideos(data.items, prefs, {
      queryTerms: nl.keywords,
      hideWatched: false,
    });

    res.json({
      items,
      parsedQuery: nl,
      nextPageToken: data.nextPageToken,
      totalResults: data.totalResults,
      cached: data.cached,
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/feed', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prefs = preferencesSchema.parse(req.body?.preferences || {}) as UserPreferences;
    const topics = Array.from(new Set([...prefs.interests, ...prefs.categories]));
    const primaryTopic = topics[0] || 'Science documentaries';
    const secondaryTopic = topics[1] || 'History mysteries';
    const lang = prefs.languages[0] || undefined;

    // Quota-conscious batching: 3 targeted searches + optional 1 favorite creator search
    const allCategories = Object.keys(CATEGORY_KEYWORDS);
    const freshTopic =
      allCategories.find((c) => !topics.includes(c) && !prefs.dislikedTopics.includes(c)) || 'Space';

    const monthAgo = new Date(Date.now() - 30 * 86_400_000).toISOString();

    const tasks = [
      searchYouTubeVideos({
        q: `${primaryTopic} ${secondaryTopic}`,
        maxResults: 18,
        language: lang,
        duration: prefs.durationPreference !== 'any' ? prefs.durationPreference : undefined,
      }),
      searchYouTubeVideos({
        q: `${primaryTopic} explained deep dive`,
        maxResults: 12,
        language: lang,
        publishedAfter: monthAgo,
        order: 'date',
      }),
      searchYouTubeVideos({
        q: `${freshTopic} documentary fascinating`,
        maxResults: 10,
        language: lang,
      }),
    ];

    if (prefs.favoriteChannels.length > 0) {
      tasks.push(
        searchYouTubeVideos({
          q: prefs.favoriteChannels.slice(0, 2).join(' '),
          maxResults: 10,
          order: 'date',
        })
      );
    }

    const results = await Promise.all(tasks);
    const pool = results.flatMap((r) => r.items);
    const cached = results.every((r) => r.cached);

    const ranked = rankVideos(pool, prefs, { hideWatched: true });
    const discoveryRanked = rankVideos(results[2].items, prefs, { isDiscovery: true, hideWatched: true });

    const favLower = prefs.favoriteChannels.map((c) => c.toLowerCase());
    const fromFav = results[3]
      ? rankVideos(results[3].items, prefs).filter((v) =>
          favLower.some((f) => v.channelTitle.toLowerCase().includes(f))
        )
      : [];

    const payload: FeedResponse = {
      recommendedForYou: ranked.slice(0, 8),
      basedOnInterests: ranked.filter((v) => v.breakdown.interest >= 50).slice(0, 8),
      discoverSomethingNew: discoveryRanked.slice(0, 6),
      hiddenGems: ranked.filter((v) => v.isHiddenGem).slice(0, 6),
      trendingInCategories: [...results[1].items]
        .sort((a, b) => (b.likeCount || 0) - (a.likeCount || 0))
        .slice(0, 6)
        .map((v) => rankVideos([v], prefs)[0])
        .filter(Boolean),
      fromFavoriteCreators: fromFav.slice(0, 6),
      continueExploring: ranked.slice(4, 10),
      quotaNote: 'Results are cached for 30 minutes to protect your YouTube Data API v3 daily quota.',
      cached,
    };

    res.json(payload);
  } catch (err) {
    next(err);
  }
});

app.post('/api/discover', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      preferences: preferencesSchema.default({}),
      discoveryMode: z.number().min(0).max(100).default(50),
      regionCode: z.string().length(2).optional(),
    });
    const { preferences, discoveryMode, regionCode } = schema.parse(req.body || {});
    const prefs = preferences as UserPreferences;
    const userTopics = new Set([...prefs.interests, ...prefs.categories].map((t) => t.toLowerCase()));
    const allCats = Object.keys(CATEGORY_KEYWORDS);
    const outsideCats = allCats.filter((c) => !userTopics.has(c.toLowerCase()));
    const pickA = outsideCats[discoveryMode % Math.max(1, outsideCats.length)] || 'Geography';
    const pickB = outsideCats[(discoveryMode + 3) % Math.max(1, outsideCats.length)] || 'Psychology';
    const weekAgo = new Date(Date.now() - 14 * 86_400_000).toISOString();

    const [unexpected, underrated, international, recent] = await Promise.all([
      searchYouTubeVideos({ q: `${pickA} fascinating video essay`, maxResults: 8 }),
      searchYouTubeVideos({ q: `${pickB} hidden gems documentary`, maxResults: 10 }),
      searchYouTubeVideos({
        q: `${prefs.interests[0] || 'Travel'} culture documentary`,
        maxResults: 8,
        regionCode: regionCode || 'JP',
      }),
      searchYouTubeVideos({
        q: `${prefs.interests[0] || 'Science'} ${pickA}`,
        maxResults: 8,
        publishedAfter: weekAgo,
        order: 'date',
      }),
    ]);

    res.json({
      discoveryMode,
      exploredTopics: [pickA, pickB],
      unexpected: rankVideos(unexpected.items, prefs, { isDiscovery: true }).slice(0, 6),
      underratedCreators: rankVideos(underrated.items, prefs, { isDiscovery: true })
        .filter((v) => (v.channelSubscribers ?? 0) <= 250_000 || (v.viewCount ?? 0) <= 250_000)
        .slice(0, 6),
      fromDifferentCountries: rankVideos(international.items, prefs, { isDiscovery: true }).slice(0, 6),
      recentlyPublished: rankVideos(recent.items, prefs, { isDiscovery: true }).slice(0, 6),
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/videos/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = z.string().regex(/^[a-zA-Z0-9_-]{6,20}$/).parse(req.params.id);
    const items = await fetchVideosByIds([id]);
    if (!items.length) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Video not found on YouTube.' });
      return;
    }
    res.json({ video: items[0] });
  } catch (err) {
    next(err);
  }
});

app.get('/api/channels/search', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = z.string().trim().min(1).max(100).parse(req.query.q);
    const channels = await searchChannels(q);
    res.json({ channels });
  } catch (err) {
    next(err);
  }
});

// Central error handler
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ApiKeyMissingError) {
    res.status(err.status).json({
      error: err.code,
      setupRequired: true,
      message: err.message,
    });
    return;
  }
  if (err instanceof YouTubeApiError) {
    res.status(err.status).json({ error: err.code, message: err.message });
    return;
  }
  if (err instanceof z.ZodError) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid request input.', issues: err.issues });
    return;
  }
  console.error('Unhandled API error:', err);
  res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Unexpected server error.' });
});

app.listen(config.port, () => {
  console.log(`YouTune AI API running on http://localhost:${config.port}`);
  if (!hasYouTubeKey()) {
    console.log('⚠️  YOUTUBE_API_KEY not set — /api/health reports setupRequired: true');
  }
});
