import { RefreshCw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiSetupScreen } from '../components/ApiSetupScreen';
import { VideoCard } from '../components/VideoCard';
import { ApiError, fetchHomeFeed } from '../lib/api';
import type { FeedResponse, HealthResponse, ScoredVideo, UserPreferences } from '../types';

interface HomePageProps {
  darkMode: boolean;
  displayName: string;
  preferences: UserPreferences;
  health: HealthResponse | null;
  checkingHealth: boolean;
  onRecheckHealth: () => void;
  onEditInterests: () => void;
  onOpenVideo: (v: ScoredVideo) => void;
  onLike: (v: ScoredVideo) => void;
  onDislike: (v: ScoredVideo) => void;
  onWatched: (v: ScoredVideo) => void;
  onSave: (v: ScoredVideo) => void;
  onBlockTopic: (v: ScoredVideo) => void;
  onOpenSearch: (prompt?: string) => void;
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="rounded-2xl border border-white/8 bg-[#12161f] overflow-hidden animate-pulse">
          <div className="aspect-video bg-white/5" />
          <div className="p-3.5 space-y-2.5">
            <div className="h-4 bg-white/10 rounded w-5/6" />
            <div className="h-3 bg-white/5 rounded w-1/2" />
            <div className="h-7 bg-white/5 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function HomePage({
  darkMode,
  displayName,
  preferences,
  health,
  checkingHealth,
  onRecheckHealth,
  onEditInterests,
  onOpenVideo,
  onLike,
  onDislike,
  onWatched,
  onSave,
  onBlockTopic,
  onOpenSearch,
}: HomePageProps) {
  const [feed, setFeed] = useState<FeedResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [setupNeeded, setSetupNeeded] = useState(false);

  const loadFeed = useCallback(async () => {
    if (!health?.youtubeConfigured) {
      setSetupNeeded(true);
      setFeed(null);
      return;
    }
    setLoading(true);
    setError(null);
    setSetupNeeded(false);
    try {
      const data = await fetchHomeFeed(preferences);
      setFeed(data);
    } catch (err) {
      if (err instanceof ApiError && err.setupRequired) {
        setSetupNeeded(true);
      } else {
        setError(err instanceof Error ? err.message : 'Could not load feed.');
      }
    } finally {
      setLoading(false);
    }
  }, [health?.youtubeConfigured, preferences]);

  useEffect(() => {
    if (health?.youtubeConfigured) {
      loadFeed();
    } else if (health) {
      setSetupNeeded(true);
    }
  }, [health, loadFeed]);

  const cardProps = (v: ScoredVideo) => ({
    video: v,
    darkMode,
    isLiked: preferences.likedVideoIds.includes(v.id),
    isSaved: preferences.savedVideoIds.includes(v.id),
    isWatched: preferences.watchedVideoIds.includes(v.id),
    onOpen: onOpenVideo,
    onLike,
    onDislike,
    onWatched,
    onSave,
    onBlockTopic,
  });

  const sections = feed
    ? [
        { title: '1. Recommended For You', subtitle: 'Ranked by your weighted preference engine', items: feed.recommendedForYou },
        { title: '2. Based On Your Interests', subtitle: `Tuned to ${preferences.interests.slice(0, 3).join(', ') || 'your topics'}`, items: feed.basedOnInterests },
        { title: '3. Discover Something New', subtitle: 'Fresh topics outside your usual bubble', items: feed.discoverSomethingNew },
        { title: '4. Hidden Gems', subtitle: 'Strong interest match from smaller or underrated channels', items: feed.hiddenGems },
        { title: '5. Trending In Your Categories', subtitle: 'Recent uploads gaining strong engagement', items: feed.trendingInCategories },
        { title: '6. New Videos From Favourite Creators', subtitle: preferences.favoriteChannels.length ? `Tracking ${preferences.favoriteChannels.slice(0, 3).join(', ')}` : 'Add favourite channels in Profile to unlock', items: feed.fromFavoriteCreators },
        { title: '7. Continue Exploring', subtitle: 'More picks tailored to your profile', items: feed.continueExploring },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className={`text-xs font-medium ${darkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>
            Welcome back, {displayName}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Your Personalized Feed</h1>
          <p className={`text-xs mt-1 ${darkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>
            Your interests. Your videos. Your world.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onEditInterests}
            className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition cursor-pointer ${
              darkMode ? 'border-white/12 bg-white/[0.04] hover:border-white/25' : 'border-zinc-200 bg-white hover:border-zinc-300'
            }`}
          >
            Tune Interests
          </button>
          <button
            type="button"
            onClick={loadFeed}
            disabled={loading || !health?.youtubeConfigured}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#ff4f5e] hover:bg-[#ff6673] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Active Interest Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
        {preferences.interests.map((topic) => (
          <button
            key={topic}
            type="button"
            onClick={() => onOpenSearch(topic)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
              darkMode
                ? 'bg-[#12161f] border-white/10 text-zinc-200 hover:border-[#ff4f5e]/60'
                : 'bg-white border-zinc-200 text-zinc-700 hover:border-[#ff4f5e]'
            }`}
          >
            {topic}
          </button>
        ))}
      </div>

      {/* Missing API Key / Server Setup Screen (NO fake videos!) */}
      {(!health?.youtubeConfigured || setupNeeded) && (
        <ApiSetupScreen
          darkMode={darkMode}
          onRecheck={onRecheckHealth}
          checking={checkingHealth}
          serverReachable={Boolean(health?.ok)}
          errorMessage={error}
        />
      )}

      {health?.youtubeConfigured && error && !setupNeeded && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
          {error}
        </div>
      )}

      {health?.youtubeConfigured && loading && <SkeletonGrid />}

      {health?.youtubeConfigured && !loading && feed && (
        <div className="space-y-8">
          {sections.map((section) => (
            <section key={section.title} className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-bold tracking-tight flex items-center gap-2">
                    {section.title}
                  </h2>
                  <p className={`text-xs ${darkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>{section.subtitle}</p>
                </div>
              </div>
              {section.items.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {section.items.map((v) => (
                    <VideoCard key={`${section.title}-${v.id}`} {...cardProps(v)} />
                  ))}
                </div>
              ) : (
                <div className={`rounded-2xl border p-5 text-xs flex items-center gap-2 ${
                  darkMode ? 'border-white/8 bg-white/[0.02] text-zinc-400' : 'border-zinc-200 bg-zinc-50 text-zinc-500'
                }`}>
                  <Sparkles className="w-4 h-4 text-[#ff4f5e] shrink-0" />
                  No videos matched this section right now. Try adjusting your favourite creators or topic filters.
                </div>
              )}
            </section>
          ))}
          <p className={`text-[11px] text-center ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>
            {feed.quotaNote} {feed.cached ? '(Served from quota-saving cache)' : '(Freshly fetched via YouTube Data API v3)'}
          </p>
        </div>
      )}
    </div>
  );
}
