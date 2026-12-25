import { Compass, Globe2, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiSetupScreen } from '../components/ApiSetupScreen';
import { VideoCard } from '../components/VideoCard';
import { REGIONS } from '../data/catalog';
import { fetchDiscover } from '../lib/api';
import type { DiscoverResponse, HealthResponse, ScoredVideo, UserPreferences } from '../types';

interface DiscoverPageProps {
  darkMode: boolean;
  preferences: UserPreferences;
  health: HealthResponse | null;
  checkingHealth: boolean;
  onRecheckHealth: () => void;
  onOpenVideo: (v: ScoredVideo) => void;
  onLike: (v: ScoredVideo) => void;
  onDislike: (v: ScoredVideo) => void;
  onWatched: (v: ScoredVideo) => void;
  onSave: (v: ScoredVideo) => void;
  onBlockTopic: (v: ScoredVideo) => void;
}

export function DiscoverPage({
  darkMode,
  preferences,
  health,
  checkingHealth,
  onRecheckHealth,
  onOpenVideo,
  onLike,
  onDislike,
  onWatched,
  onSave,
  onBlockTopic,
}: DiscoverPageProps) {
  const [discoveryMode, setDiscoveryMode] = useState(50);
  const [region, setRegion] = useState('JP');
  const [data, setData] = useState<DiscoverResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!health?.youtubeConfigured) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchDiscover(preferences, discoveryMode, region);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Discovery request failed.');
    } finally {
      setLoading(false);
    }
  }, [health?.youtubeConfigured, preferences, discoveryMode, region]);

  useEffect(() => {
    load();
  }, [health?.youtubeConfigured, region]); // eslint-disable-line react-hooks/exhaustive-deps

  const cardSurface = darkMode ? 'bg-[#12161f] border-white/10' : 'bg-white border-zinc-200';
  const muted = darkMode ? 'text-zinc-400' : 'text-zinc-500';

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
          <Compass className="w-6 h-6 text-[#ff4f5e]" /> Advanced Discovery
        </h1>
        <p className={`text-xs mt-1 ${muted}`}>
          Break out of the algorithm bubble with unexpected picks, underrated creators, and global perspectives.
        </p>
      </div>

      {/* Discovery Mode Control Bar */}
      <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${cardSurface}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">Discovery Mode Balance</span>
              <span className="text-[#ff4f5e] font-bold">{discoveryMode}% Exploration</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={10}
              value={discoveryMode}
              onChange={(e) => setDiscoveryMode(Number(e.target.value))}
              className="w-full accent-[#ff4f5e]"
            />
            <div className={`flex justify-between text-[11px] ${muted}`}>
              <span>Close to my interests</span>
              <span>Wild &amp; unexpected</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Globe2 className={`w-4 h-4 ${muted}`} />
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              aria-label="Explore country"
              className={`px-3 py-2 rounded-xl border text-xs ${
                darkMode ? 'bg-white/[0.04] border-white/10 text-zinc-100' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
              }`}
            >
              {REGIONS.map((r) => (
                <option key={r.code} value={r.code}>{r.label}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={load}
              disabled={loading || !health?.youtubeConfigured}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ff4f5e] hover:bg-[#ff6673] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Explore
            </button>
          </div>
        </div>
        {data?.exploredTopics && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={muted}>Exploring outside topics:</span>
            {data.exploredTopics.map((t) => (
              <span key={t} className="px-2.5 py-0.5 rounded-full bg-[#ff4f5e]/14 text-[#ff4f5e] font-semibold">
                {t}
              </span>
            ))}
          </div>
        )}
      </div>

      {!health?.youtubeConfigured ? (
        <ApiSetupScreen
          darkMode={darkMode}
          onRecheck={onRecheckHealth}
          checking={checkingHealth}
          serverReachable={Boolean(health?.ok)}
        />
      ) : error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">{error}</div>
      ) : loading ? (
        <div className="py-12 text-center text-sm text-zinc-400">Discovering fresh creators and global videos…</div>
      ) : data ? (
        <div className="space-y-8">
          {[
            { title: 'Unexpected Recommendations', items: data.unexpected },
            { title: 'Underrated Creators', items: data.underratedCreators },
            { title: `From Around the World (${REGIONS.find((r) => r.code === region)?.label || region})`, items: data.fromDifferentCountries },
            { title: 'Recently Published', items: data.recentlyPublished },
          ].map((group) => (
            <section key={group.title} className="space-y-3">
              <h2 className="text-base sm:text-lg font-bold">{group.title}</h2>
              {group.items.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {group.items.map((v) => <VideoCard key={`${group.title}-${v.id}`} {...cardProps(v)} />)}
                </div>
              ) : (
                <p className={`text-xs ${muted}`}>No videos found for this section yet — try clicking Explore with a different percentage.</p>
              )}
            </section>
          ))}
        </div>
      ) : null}
    </div>
  );
}
