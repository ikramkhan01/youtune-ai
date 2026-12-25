import { Clock, History, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiSetupScreen } from '../components/ApiSetupScreen';
import { VideoCard } from '../components/VideoCard';
import { CATEGORIES, EXAMPLE_PROMPTS, LANGUAGES } from '../data/catalog';
import { ApiError, searchVideos } from '../lib/api';
import type { DurationPref, HealthResponse, ParsedQuery, ScoredVideo, UserPreferences } from '../types';

interface SearchPageProps {
  darkMode: boolean;
  initialQuery: string;
  preferences: UserPreferences;
  health: HealthResponse | null;
  checkingHealth: boolean;
  onRecheckHealth: () => void;
  onSaveSearch: (q: string) => void;
  onOpenVideo: (v: ScoredVideo) => void;
  onLike: (v: ScoredVideo) => void;
  onDislike: (v: ScoredVideo) => void;
  onWatched: (v: ScoredVideo) => void;
  onSave: (v: ScoredVideo) => void;
  onBlockTopic: (v: ScoredVideo) => void;
}

export function SearchPage({
  darkMode,
  initialQuery,
  preferences,
  health,
  checkingHealth,
  onRecheckHealth,
  onSaveSearch,
  onOpenVideo,
  onLike,
  onDislike,
  onWatched,
  onSave,
  onBlockTopic,
}: SearchPageProps) {
  const [query, setQuery] = useState(initialQuery);
  const [language, setLanguage] = useState('any');
  const [duration, setDuration] = useState<DurationPref>('any');
  const [uploadDate, setUploadDate] = useState<'any' | 'today' | 'week' | 'month' | 'year'>('any');
  const [category, setCategory] = useState('all');
  const [order, setOrder] = useState<'relevance' | 'date' | 'viewCount' | 'rating'>('relevance');
  const [showFilters, setShowFilters] = useState(false);

  const [results, setResults] = useState<ScoredVideo[]>([]);
  const [parsed, setParsed] = useState<ParsedQuery | null>(null);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [setupNeeded, setSetupNeeded] = useState(false);

  const runSearch = useCallback(
    async (qText: string, pageToken?: string) => {
      const trimmed = qText.trim();
      if (!trimmed) return;
      if (!health?.youtubeConfigured) {
        setSetupNeeded(true);
        return;
      }

      if (pageToken) setLoadingMore(true);
      else setLoading(true);
      setError(null);
      setSetupNeeded(false);

      try {
        const res = await searchVideos({
          query: trimmed,
          pageToken,
          language,
          duration,
          uploadDate,
          category,
          order,
          maxResults: 12,
          preferences,
        });
        setParsed(res.parsedQuery);
        setNextPageToken(res.nextPageToken);
        setResults((prev) => (pageToken ? [...prev, ...res.items] : res.items));
        if (!pageToken) onSaveSearch(trimmed);
      } catch (err) {
        if (err instanceof ApiError && err.setupRequired) setSetupNeeded(true);
        else setError(err instanceof Error ? err.message : 'Search failed.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [health?.youtubeConfigured, language, duration, uploadDate, category, order, preferences, onSaveSearch]
  );

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      if (health?.youtubeConfigured) runSearch(initialQuery);
    }
  }, [initialQuery]); // eslint-disable-line react-hooks/exhaustive-deps

  const cardSurface = darkMode ? 'bg-[#12161f] border-white/10' : 'bg-white border-zinc-200';
  const inputCls = darkMode
    ? 'bg-white/[0.04] border-white/10 text-zinc-100 placeholder-zinc-500'
    : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400';
  const muted = darkMode ? 'text-zinc-400' : 'text-zinc-500';

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Smart Search</h1>
        <p className={`text-xs mt-1 ${muted}`}>
          Describe what you want in natural language — YouTune AI extracts topics, intent, and duration hints automatically.
        </p>
      </div>

      {/* Search Form */}
      <form
        onSubmit={(e) => { e.preventDefault(); runSearch(query); }}
        className={`rounded-2xl border p-3 sm:p-4 space-y-3 ${cardSurface}`}
      >
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Try: "ancient civilizations, mysteries, lost cities and travel vlogs"'
              className={`w-full pl-10 pr-3 py-2.5 rounded-xl border text-sm focus:outline-none focus:border-[#ff4f5e] ${inputCls}`}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            aria-label="Toggle filters"
            className={`px-3 rounded-xl border transition cursor-pointer ${
              showFilters ? 'border-[#ff4f5e] text-[#ff4f5e] bg-[#ff4f5e]/10' : inputCls
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="px-4 sm:px-5 rounded-xl bg-[#ff4f5e] hover:bg-[#ff6673] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            Search
          </button>
        </div>

        {/* Filter Drawer */}
        {showFilters && (
          <div className={`grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-3 border-t text-xs ${darkMode ? 'border-white/8' : 'border-zinc-200'}`}>
            <label className="space-y-1">
              <span className={muted}>Language</span>
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}>
                <option value="any">Any</option>
                {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
              </select>
            </label>
            <label className="space-y-1">
              <span className={muted}>Duration</span>
              <select value={duration} onChange={(e) => setDuration(e.target.value as DurationPref)} className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}>
                <option value="any">Any length</option>
                <option value="short">Short (&lt;4m)</option>
                <option value="medium">Medium (4–20m)</option>
                <option value="long">Long (&gt;20m)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className={muted}>Upload Date</span>
              <select value={uploadDate} onChange={(e) => setUploadDate(e.target.value as typeof uploadDate)} className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}>
                <option value="any">Anytime</option>
                <option value="today">Today</option>
                <option value="week">This week</option>
                <option value="month">This month</option>
                <option value="year">This year</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className={muted}>Category</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}>
                <option value="all">All</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="space-y-1 col-span-2 sm:col-span-1">
              <span className={muted}>Sort</span>
              <select value={order} onChange={(e) => setOrder(e.target.value as typeof order)} className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}>
                <option value="relevance">Relevance</option>
                <option value="date">Newest</option>
                <option value="rating">Top Rated</option>
                <option value="viewCount">Most Viewed</option>
              </select>
            </label>
          </div>
        )}
      </form>

      {/* Natural Language Example Prompts */}
      <div className="space-y-2">
        <div className={`text-xs font-medium flex items-center gap-1.5 ${muted}`}>
          <Sparkles className="w-3.5 h-3.5 text-[#ff4f5e]" /> Try a natural-language search:
        </div>
        <div className="flex flex-wrap gap-1.5">
          {EXAMPLE_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => { setQuery(p); runSearch(p); }}
              className={`text-left text-xs px-3 py-1.5 rounded-full border transition cursor-pointer ${
                darkMode ? 'bg-white/[0.03] border-white/10 text-zinc-300 hover:border-[#ff4f5e]/50' : 'bg-white border-zinc-200 text-zinc-700 hover:border-[#ff4f5e]'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Parsed Intent Banner */}
      {parsed && (
        <div className={`rounded-xl border px-3.5 py-2.5 text-xs flex flex-wrap items-center gap-2 ${
          darkMode ? 'bg-white/[0.03] border-white/8' : 'bg-zinc-50 border-zinc-200'
        }`}>
          <span className={muted}>Searching YouTube for:</span>
          <strong className="text-[#ff4f5e]">{parsed.cleanQuery}</strong>
          {parsed.matchedCategories.map((c) => (
            <span key={c} className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-medium">{c}</span>
          ))}
          {parsed.inferredDuration && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400">
              <Clock className="w-3 h-3" /> {parsed.inferredDuration}
            </span>
          )}
        </div>
      )}

      {/* Search History */}
      {results.length === 0 && preferences.searchHistory.length > 0 && health?.youtubeConfigured && (
        <div className="space-y-2">
          <div className={`text-xs font-medium flex items-center gap-1.5 ${muted}`}>
            <History className="w-3.5 h-3.5" /> Recent searches in YouTune AI
          </div>
          <div className="flex flex-wrap gap-1.5">
            {preferences.searchHistory.slice(0, 8).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => { setQuery(h); runSearch(h); }}
                className={`text-xs px-2.5 py-1 rounded-lg border cursor-pointer ${cardSurface}`}
              >
                {h}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* API Setup Screen when key missing */}
      {(!health?.youtubeConfigured || setupNeeded) && (
        <ApiSetupScreen
          darkMode={darkMode}
          onRecheck={onRecheckHealth}
          checking={checkingHealth}
          serverReachable={Boolean(health?.ok)}
          errorMessage={error}
        />
      )}

      {error && !setupNeeded && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">{error}</div>
      )}

      {loading && <div className="py-10 text-center text-sm text-zinc-400">Searching official YouTube Data API v3…</div>}

      {!loading && results.length > 0 && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {results.map((v) => (
              <VideoCard
                key={v.id}
                video={v}
                darkMode={darkMode}
                isLiked={preferences.likedVideoIds.includes(v.id)}
                isSaved={preferences.savedVideoIds.includes(v.id)}
                isWatched={preferences.watchedVideoIds.includes(v.id)}
                onOpen={onOpenVideo}
                onLike={onLike}
                onDislike={onDislike}
                onWatched={onWatched}
                onSave={onSave}
                onBlockTopic={onBlockTopic}
              />
            ))}
          </div>

          {nextPageToken && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => runSearch(query, nextPageToken)}
                disabled={loadingMore}
                className={`px-5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${cardSurface} hover:border-[#ff4f5e]`}
              >
                {loadingMore ? 'Loading more…' : 'Load More Results'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
