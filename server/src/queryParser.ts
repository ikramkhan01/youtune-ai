import type { DurationPref, ParsedQuery } from './types.js';

export const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Anime: ['anime', 'manga', 'one piece', 'shonen', 'seinen', 'world-building', 'worldbuilding', 'studio ghibli', 'otaku', 'naruto', 'attack on titan'],
  Gaming: ['gaming', 'gameplay', 'video game', 'esports', 'rpg', 'indie game', 'walkthrough', 'game design', 'playstation', 'nintendo', 'pc gaming'],
  Roblox: ['roblox', 'blox fruits', 'robux', 'roblox studio', 'obby', 'brookhaven', 'adopt me'],
  Technology: ['tech', 'technology', 'ai', 'artificial intelligence', 'coding', 'programming', 'gadget', 'smartphone', 'software', 'hardware', 'robotics'],
  Science: ['science', 'physics', 'biology', 'chemistry', 'experiment', 'quantum', 'nature', 'evolution', 'neuroscience', 'engineering'],
  History: ['history', 'ancient', 'civilization', 'civilizations', 'empire', 'medieval', 'world war', 'archaeology', 'lost city', 'lost cities', 'dynasty'],
  Geography: ['geography', 'map', 'maps', 'country', 'countries', 'continent', 'border', 'island', 'ocean', 'city', 'cities', 'atlas'],
  Mystery: ['mystery', 'mysteries', 'unsolved', 'conspiracy', 'secret', 'secrets', 'enigma', 'lost', 'disappearance', 'strange', 'hidden'],
  Documentaries: ['documentary', 'documentaries', 'behind the scenes', 'investigation', 'deep dive', 'exposed', 'underworld', 'inside look', 'real story'],
  'Movies and TV shows': ['movie', 'movies', 'film', 'cinema', 'tv show', 'series', 'breakdown', 'ending explained', 'trailer', 'review', 'director'],
  Psychology: ['psychology', 'human mind', 'behavior', 'mental', 'habit', 'cognitive', 'bias', 'manipulation', 'body language', 'sociology'],
  Space: ['space', 'nasa', 'galaxy', 'universe', 'planet', 'black hole', 'astronomy', 'mars', 'james webb', 'cosmos', 'telescope', 'rocket'],
  'Facts and discoveries': ['facts', 'discovery', 'discoveries', 'amazing', 'did you know', 'science facts', 'mind blowing', 'weird facts', 'curiosity'],
  Education: ['education', 'learn', 'explained', 'tutorial', 'lesson', 'course', 'how to', 'study', 'guide', 'lecture'],
  Comedy: ['comedy', 'funny', 'stand up', 'parody', 'sketch', 'meme', 'hilarious', 'roast', 'prank'],
  Adventure: ['adventure', 'expedition', 'survival', 'climbing', 'exploring', 'extreme', 'challenge', 'wilderness', 'jungle'],
  'Travel vlogs': ['travel', 'vlog', 'vlogs', 'tour', 'backpacking', 'street food', 'city guide', 'trip', 'underworld', 'nightlife'],
};

const STOP_WORDS = new Set([
  'recommend', 'recommended', 'suggest', 'show', 'me', 'find', 'search',
  'give', 'some', 'interesting', 'good', 'best', 'great', 'cool', 'videos',
  'video', 'youtube', 'about', 'on', 'the', 'a', 'an', 'and', 'or', 'of',
  'to', 'for', 'in', 'with', 'like', 'what', 'happens', 'that', 'this',
  'please', 'want', 'watch', 'looking', 'ts', 'things', 'stuff',
]);

const INTENT_RULES: Array<{ tag: string; patterns: RegExp[] }> = [
  { tag: 'documentary', patterns: [/\bdocumentar(y|ies)\b/i, /\bdeep dive\b/i, /\binvestigat/i] },
  { tag: 'behind-the-scenes', patterns: [/\bbehind the scenes?\b/i, /\bunderworld\b/i, /\binside\b/i, /\bsecret side\b/i] },
  { tag: 'travel', patterns: [/\btravel\b/i, /\bvlogs?\b/i, /\bcity\b/i, /\btour\b/i] },
  { tag: 'mystery', patterns: [/\bmyster(y|ies)\b/i, /\blost cit/i, /\bunsolved\b/i, /\bhidden\b/i] },
  { tag: 'explainer', patterns: [/\bexplain(ed|er)?\b/i, /\bhow\b/i, /\bwhy\b/i, /\bwhat happens\b/i] },
];

export function parseNaturalLanguageQuery(rawInput: string): ParsedQuery {
  const raw = rawInput.trim();
  const lower = raw.toLowerCase();

  const matchedCategories: string[] = [];
  for (const [category, terms] of Object.entries(CATEGORY_KEYWORDS)) {
    if (terms.some((term) => lower.includes(term))) {
      matchedCategories.push(category);
    }
  }

  const intentTags: string[] = [];
  for (const rule of INTENT_RULES) {
    if (rule.patterns.some((re) => re.test(lower))) {
      intentTags.push(rule.tag);
    }
  }

  let inferredDuration: DurationPref | undefined;
  if (/\b(short|quick|under 5|brief|bite[- ]sized)\b/i.test(lower)) {
    inferredDuration = 'short';
  } else if (/\b(long|full documentary|deep dive|hour|essay)\b/i.test(lower)) {
    inferredDuration = 'long';
  } else if (/\b(10 min|15 min|medium)\b/i.test(lower)) {
    inferredDuration = 'medium';
  }

  // Extract meaningful search keywords (deduped)
  const tokenized = lower
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));

  const seen = new Set<string>();
  const keywords: string[] = [];
  for (const token of tokenized) {
    if (!seen.has(token)) {
      seen.add(token);
      keywords.push(token);
    }
  }

  // Keep YouTube API query concise (top 8 meaningful terms) so results stay rich
  const cleanQuery = keywords.length > 0 ? keywords.slice(0, 8).join(' ') : raw;

  return {
    raw,
    cleanQuery,
    matchedCategories: matchedCategories.slice(0, 5),
    intentTags,
    inferredDuration,
    keywords: keywords.slice(0, 12),
  };
}

export function inferCategoryForText(text: string): string | undefined {
  const lower = text.toLowerCase();
  let bestCat: string | undefined;
  let bestHits = 0;

  for (const [cat, terms] of Object.entries(CATEGORY_KEYWORDS)) {
    let hits = 0;
    for (const term of terms) {
      if (lower.includes(term)) hits++;
    }
    if (hits > bestHits) {
      bestHits = hits;
      bestCat = cat;
    }
  }
  return bestHits > 0 ? bestCat : undefined;
}
