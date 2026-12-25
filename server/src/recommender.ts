import { CATEGORY_KEYWORDS, inferCategoryForText } from './queryParser.js';
import {
  DEFAULT_WEIGHTS,
  type DurationPref,
  type ScoreBreakdown,
  type ScoredVideo,
  type ScoringWeights,
  type UserPreferences,
  type VideoItem,
} from './types.js';

export function normalizeWeights(input?: Partial<ScoringWeights>): ScoringWeights {
  const raw: ScoringWeights = {
    interest: Math.max(0, input?.interest ?? DEFAULT_WEIGHTS.interest),
    similarity: Math.max(0, input?.similarity ?? DEFAULT_WEIGHTS.similarity),
    creator: Math.max(0, input?.creator ?? DEFAULT_WEIGHTS.creator),
    language: Math.max(0, input?.language ?? DEFAULT_WEIGHTS.language),
    duration: Math.max(0, input?.duration ?? DEFAULT_WEIGHTS.duration),
    feedback: Math.max(0, input?.feedback ?? DEFAULT_WEIGHTS.feedback),
  };
  const sum = raw.interest + raw.similarity + raw.creator + raw.language + raw.duration + raw.feedback;
  if (sum <= 0) return { ...DEFAULT_WEIGHTS };
  return {
    interest: raw.interest / sum,
    similarity: raw.similarity / sum,
    creator: raw.creator / sum,
    language: raw.language / sum,
    duration: raw.duration / sum,
    feedback: raw.feedback / sum,
  };
}

function durationScore(seconds: number | null, pref: DurationPref): number {
  if (pref === 'any' || seconds === null) return 0.7;
  if (pref === 'short') return seconds <= 300 ? 1 : seconds <= 600 ? 0.55 : 0.15;
  if (pref === 'medium') return seconds >= 240 && seconds <= 1200 ? 1 : seconds <= 1800 ? 0.6 : 0.25;
  if (pref === 'long') return seconds >= 1080 ? 1 : seconds >= 600 ? 0.6 : 0.2;
  return 0.7;
}

function languageScore(videoLang: string | null | undefined, prefs: string[]): number {
  if (!prefs.length) return 0.75;
  if (!videoLang) return 0.55;
  const v = videoLang.toLowerCase();
  const matched = prefs.some((p) => {
    const code = p.toLowerCase().slice(0, 2);
    return v === code || v.startsWith(`${code}-`) || v.includes(code);
  });
  return matched ? 1 : 0.15;
}

function isExcluded(video: VideoItem, prefs: UserPreferences): boolean {
  const haystack = `${video.title} ${video.description} ${video.channelTitle} ${(video.tags || []).join(' ')}`.toLowerCase();
  const blocked = [...(prefs.dislikedTopics || []), ...(prefs.blockedTopics || [])]
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

  if (blocked.some((term) => haystack.includes(term))) return true;
  if ((prefs.dislikedVideoIds || []).includes(video.id)) return true;
  return false;
}

function tokenOverlapScore(text: string, terms: string[]): number {
  if (!terms.length) return 0.35;
  const lower = text.toLowerCase();
  let hits = 0;
  for (const term of terms) {
    if (term.length >= 2 && lower.includes(term.toLowerCase())) hits++;
  }
  return Math.min(1, hits / Math.min(4, terms.length));
}

function engagementRatioBonus(video: VideoItem): number {
  // Subtle quality signal based on like-to-view ratio rather than raw view count
  if (!video.viewCount || !video.likeCount || video.viewCount < 100) return 0.5;
  const ratio = video.likeCount / video.viewCount;
  return Math.min(1, ratio / 0.06); // ~6% likes is very strong engagement
}

function buildReason(
  video: VideoItem,
  breakdown: ScoreBreakdown,
  matchedInterest: string | undefined,
  matchedCreator: boolean,
  isHiddenGem: boolean,
  isDiscovery: boolean
): string {
  if (matchedCreator) return `From ${video.channelTitle}, a creator you follow.`;
  if (isHiddenGem && matchedInterest) {
    return `Hidden gem from an underrated creator matching your interest in ${matchedInterest}.`;
  }
  if (isDiscovery) {
    return matchedInterest
      ? `Expands beyond your usual feed with a fresh take on ${matchedInterest}.`
      : `Unexpected pick to broaden your discovery beyond your usual topics.`;
  }
  if (breakdown.feedback >= 0.8) return 'Similar to videos and topics you liked.';
  if (matchedInterest) return `Matches your interest in ${matchedInterest}.`;
  if (breakdown.similarity >= 0.65) return 'Closely related to your recent searches inside YouTune AI.';
  if (breakdown.duration >= 0.9) return 'Fits your preferred video duration and style.';
  return 'Recommended based on your overall YouTune AI preference profile.';
}

export function scoreVideo(
  video: VideoItem,
  prefs: UserPreferences,
  opts: { isDiscovery?: boolean; queryTerms?: string[] } = {}
): ScoredVideo {
  const weights = normalizeWeights(prefs.weights);
  const fullText = `${video.title} ${video.description} ${(video.tags || []).join(' ')}`.toLowerCase();
  const activeInterests = Array.from(new Set([...(prefs.interests || []), ...(prefs.categories || [])]));

  // 1. Interest match (30%)
  let interestHits = 0;
  let matchedInterest: string | undefined;
  for (const interest of activeInterests) {
    const terms = CATEGORY_KEYWORDS[interest] || [interest.toLowerCase()];
    const lowerInterest = interest.toLowerCase();
    if (fullText.includes(lowerInterest) || terms.some((t) => fullText.includes(t))) {
      interestHits++;
      if (!matchedInterest) matchedInterest = interest;
    }
  }
  const inferredCat = video.matchedCategory || inferCategoryForText(fullText);
  if (!matchedInterest && inferredCat) matchedInterest = inferredCat;
  const interestVal = activeInterests.length > 0
    ? Math.min(1, interestHits > 0 ? 0.55 + interestHits * 0.22 : (inferredCat ? 0.3 : 0.15))
    : 0.5;

  // 2. Topic similarity from query / search history / content style (20%)
  const historyTerms = [
    ...(opts.queryTerms || []),
    ...(prefs.searchHistory || [])
      .slice(0, 6)
      .flatMap((q) => q.toLowerCase().split(/\s+/).filter((w) => w.length >= 4)),
  ];
  let simVal = tokenOverlapScore(fullText, historyTerms);
  if (prefs.contentStyle === 'educational' && /(explained|documentary|history|science|how|guide|lecture|deep dive)/.test(fullText)) {
    simVal = Math.min(1, simVal + 0.25);
  } else if (prefs.contentStyle === 'entertainment' && /(vlog|funny|comedy|reaction|challenge|story|gaming|anime)/.test(fullText)) {
    simVal = Math.min(1, simVal + 0.25);
  }

  // 3. Creator preference (15%)
  const favLower = (prefs.favoriteChannels || []).map((c) => c.trim().toLowerCase()).filter(Boolean);
  const matchedCreator = favLower.some(
    (c) => video.channelTitle.toLowerCase().includes(c) || video.channelId.toLowerCase() === c
  );
  const creatorVal = matchedCreator ? 1 : 0.25;

  // 4. Language match (10%)
  const languageVal = languageScore(video.language, prefs.languages || []);

  // 5. Duration preference (10%)
  const durationVal = durationScore(video.durationSeconds, prefs.durationPreference || 'any');

  // 6. User feedback & quality ratio (15%) — NOT raw view count!
  const likedTerms = (prefs.likedTerms || []).filter(Boolean);
  const likedMatch = likedTerms.length > 0 ? tokenOverlapScore(fullText, likedTerms) : 0.5;
  const isLiked = (prefs.likedVideoIds || []).includes(video.id);
  const isSaved = (prefs.savedVideoIds || []).includes(video.id);
  const quality = engagementRatioBonus(video);
  const feedbackVal = Math.min(
    1,
    (isLiked ? 0.95 : likedMatch * 0.6 + quality * 0.4) + (isSaved ? 0.1 : 0)
  );

  // Subtle boost for discovery mode: don't over-penalize lower interest overlap
  const totalRaw =
    interestVal * weights.interest +
    simVal * weights.similarity +
    creatorVal * weights.creator +
    languageVal * weights.language +
    durationVal * weights.duration +
    feedbackVal * weights.feedback;

  // Hidden gem detection: strong topic match & good engagement ratio, modest views or smaller channel
  const modestViews = video.viewCount !== null && video.viewCount >= 500 && video.viewCount <= 250_000;
  const smallCreator = video.channelSubscribers != null && video.channelSubscribers <= 200_000;
  const isHiddenGem = (modestViews || smallCreator) && (interestVal >= 0.5 || quality >= 0.6);

  const breakdown: ScoreBreakdown = {
    interest: Math.round(interestVal * 100),
    similarity: Math.round(simVal * 100),
    creator: Math.round(creatorVal * 100),
    language: Math.round(languageVal * 100),
    duration: Math.round(durationVal * 100),
    feedback: Math.round(feedbackVal * 100),
    total: Math.round(totalRaw * 100),
  };

  const reason = buildReason(video, breakdown, matchedInterest, matchedCreator, isHiddenGem, !!opts.isDiscovery);

  return {
    ...video,
    matchedCategory: inferredCat,
    score: breakdown.total,
    breakdown,
    reason,
    isHiddenGem,
  };
}

/**
 * Diversity reranker: prevents consecutive videos from repeating the same
 * channel or dominating the top slots with one single topic.
 */
export function diversifyRank(items: ScoredVideo[], maxPerChannel = 2): ScoredVideo[] {
  const pool = [...items].sort((a, b) => b.score - a.score);
  const result: ScoredVideo[] = [];
  const channelCounts = new Map<string, number>();

  while (pool.length > 0) {
    const prev = result[result.length - 1];
    let pickIdx = 0;

    for (let i = 0; i < pool.length; i++) {
      const candidate = pool[i];
      const count = channelCounts.get(candidate.channelId) || 0;
      const samePrevChannel = prev && prev.channelId === candidate.channelId;
      const samePrevCat = prev && prev.matchedCategory && prev.matchedCategory === candidate.matchedCategory;

      if (count < maxPerChannel && !samePrevChannel && !samePrevCat) {
        pickIdx = i;
        break;
      }
      if (count < maxPerChannel && !samePrevChannel && pickIdx === 0) {
        pickIdx = i;
      }
    }

    const [picked] = pool.splice(pickIdx, 1);
    channelCounts.set(picked.channelId, (channelCounts.get(picked.channelId) || 0) + 1);
    result.push(picked);
  }

  return result;
}

export function rankVideos(
  videos: VideoItem[],
  prefs: UserPreferences,
  opts: { isDiscovery?: boolean; queryTerms?: string[]; hideWatched?: boolean } = {}
): ScoredVideo[] {
  const watchedSet = new Set(prefs.watchedVideoIds || []);
  const filtered = videos.filter((v) => {
    if (isExcluded(v, prefs)) return false;
    if (opts.hideWatched && watchedSet.has(v.id)) return false;
    return true;
  });

  // Deduplicate by video id
  const seen = new Set<string>();
  const unique = filtered.filter((v) => {
    if (seen.has(v.id)) return false;
    seen.add(v.id);
    return true;
  });

  const scored = unique.map((v) => scoreVideo(v, prefs, opts));
  return diversifyRank(scored);
}
