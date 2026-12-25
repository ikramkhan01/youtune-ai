import { useCallback, useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { BottomNav } from './components/BottomNav';
import { InstallPromptBanner } from './components/InstallPromptBanner';
import { OnboardingModal } from './components/OnboardingModal';
import { VideoDetailModal } from './components/VideoDetailModal';
import { DEFAULT_WEIGHTS } from './data/catalog';
import { fetchHealth } from './lib/api';
import { extractKeywords } from './lib/format';
import { clearAllLocalData, exportUserDataJson, loadUserState, saveUserState } from './lib/storage';
import { supabase } from './lib/supabase';
import { DiscoverPage } from './pages/DiscoverPage';
import { HomePage } from './pages/HomePage';
import { ProfilePage } from './pages/ProfilePage';
import { SearchPage } from './pages/SearchPage';
import { WatchlistPage } from './pages/WatchlistPage';
import type { HealthResponse, LocalUserState, ScoredVideo, TabId, UserPreferences } from './types';

export default function App() {
  const [userState, setUserState] = useState<LocalUserState>(() => loadUserState());
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [searchSeed, setSearchSeed] = useState('');
  const [selectedVideo, setSelectedVideo] = useState<ScoredVideo | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(!userState.onboardingCompleted);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  }, []);

  // Persist user state locally
  useEffect(() => {
    saveUserState(userState);
    document.documentElement.classList.toggle('light', !userState.darkMode);
    document.documentElement.classList.toggle('dark', userState.darkMode);
  }, [userState]);

  // Check optional Supabase session
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setUserEmail(data.user.email);
    });
  }, []);

  const checkHealth = useCallback(async () => {
    setCheckingHealth(true);
    try {
      const h = await fetchHealth();
      setHealth(h);
    } catch {
      setHealth({
        ok: false,
        service: 'youtune-ai-server',
        youtubeConfigured: false,
        setupRequired: true,
        cacheTtlMinutes: 30,
        officialApi: 'YouTube Data API v3',
      });
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  const updatePrefs = (patch: Partial<UserPreferences>) => {
    setUserState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  };

  const handleOpenVideo = (v: ScoredVideo) => {
    setSelectedVideo(v);
    setUserState((prev) => ({
      ...prev,
      recentlyViewed: [
        {
          id: v.id,
          title: v.title,
          channelTitle: v.channelTitle,
          thumbnail: v.thumbnail,
          youtubeUrl: v.youtubeUrl,
          viewedAt: new Date().toISOString(),
        },
        ...prev.recentlyViewed.filter((r) => r.id !== v.id),
      ].slice(0, 20),
    }));
  };

  const handleLike = (v: ScoredVideo) => {
    const kws = extractKeywords(v.title);
    setUserState((prev) => {
      const already = prev.preferences.likedVideoIds.includes(v.id);
      return {
        ...prev,
        preferences: {
          ...prev.preferences,
          likedVideoIds: already
            ? prev.preferences.likedVideoIds.filter((id) => id !== v.id)
            : [...prev.preferences.likedVideoIds, v.id],
          dislikedVideoIds: prev.preferences.dislikedVideoIds.filter((id) => id !== v.id),
          likedTerms: Array.from(new Set([...prev.preferences.likedTerms, ...kws])).slice(-60),
        },
      };
    });
    showToast('Saved feedback — feed will prioritize similar videos.');
  };

  const handleDislike = (v: ScoredVideo) => {
    setUserState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        dislikedVideoIds: Array.from(new Set([...prev.preferences.dislikedVideoIds, v.id])),
        likedVideoIds: prev.preferences.likedVideoIds.filter((id) => id !== v.id),
      },
    }));
    showToast('Got it — we won\'t recommend this video again.');
  };

  const handleWatched = (v: ScoredVideo) => {
    setUserState((prev) => {
      const already = prev.preferences.watchedVideoIds.includes(v.id);
      return {
        ...prev,
        preferences: {
          ...prev.preferences,
          watchedVideoIds: already
            ? prev.preferences.watchedVideoIds.filter((id) => id !== v.id)
            : [...prev.preferences.watchedVideoIds, v.id],
        },
        savedVideos: prev.savedVideos.map((sv) =>
          sv.id === v.id ? { ...sv, watched: !already } : sv
        ),
      };
    });
    showToast('Watch status updated.');
  };

  const handleSave = (v: ScoredVideo) => {
    setUserState((prev) => {
      const exists = prev.savedVideos.some((sv) => sv.id === v.id);
      const nextSaved = exists
        ? prev.savedVideos.filter((sv) => sv.id !== v.id)
        : [
            {
              ...v,
              savedAt: new Date().toISOString(),
              watched: prev.preferences.watchedVideoIds.includes(v.id),
              topic: v.matchedCategory || 'General',
            },
            ...prev.savedVideos,
          ];
      return {
        ...prev,
        savedVideos: nextSaved,
        preferences: {
          ...prev.preferences,
          savedVideoIds: nextSaved.map((s) => s.id),
        },
        playlists: prev.playlists.map((pl) =>
          pl.id === 'default-watch-later'
            ? {
                ...pl,
                videoIds: exists
                  ? pl.videoIds.filter((id) => id !== v.id)
                  : Array.from(new Set([v.id, ...pl.videoIds])),
              }
            : pl
        ),
      };
    });
    showToast('Updated your Watchlist.');
  };

  const handleBlockTopic = (v: ScoredVideo) => {
    const topic = v.matchedCategory || extractKeywords(v.title)[0];
    if (!topic) return;
    setUserState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        blockedTopics: Array.from(new Set([...prev.preferences.blockedTopics, topic])),
      },
    }));
    showToast(`Blocked topic: "${topic}"`);
  };

  const handleTogglePlaylistVideo = (playlistId: string, videoId: string, videoObj?: ScoredVideo) => {
    setUserState((prev) => {
      let nextSaved = prev.savedVideos;
      if (videoObj && !nextSaved.some((sv) => sv.id === videoObj.id)) {
        nextSaved = [
          {
            ...videoObj,
            savedAt: new Date().toISOString(),
            watched: prev.preferences.watchedVideoIds.includes(videoObj.id),
            topic: videoObj.matchedCategory || 'General',
          },
          ...nextSaved,
        ];
      }
      return {
        ...prev,
        savedVideos: nextSaved,
        preferences: { ...prev.preferences, savedVideoIds: nextSaved.map((s) => s.id) },
        playlists: prev.playlists.map((pl) => {
          if (pl.id !== playlistId) return pl;
          const exists = pl.videoIds.includes(videoId);
          return {
            ...pl,
            videoIds: exists ? pl.videoIds.filter((id) => id !== videoId) : [videoId, ...pl.videoIds],
          };
        }),
      };
    });
    showToast('Playlist updated.');
  };

  const handleSaveSearch = useCallback((q: string) => {
    setUserState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        searchHistory: [q, ...prev.preferences.searchHistory.filter((x) => x !== q)].slice(0, 20),
      },
    }));
  }, []);

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setUserEmail(null);
    showToast('Signed out.');
  };

  const handleDeleteAllData = async () => {
    if (supabase && userEmail) {
      try {
        await supabase.rpc('delete_my_youtune_data');
      } catch {
        // continue clearing local state
      }
    }
    const fresh = clearAllLocalData();
    setUserState(fresh);
    setOnboardingOpen(true);
    showToast('All your YouTune AI data has been deleted.');
  };

  return (
    <div className={`min-h-screen transition-colors ${userState.darkMode ? 'bg-[#0a0c10] text-zinc-100' : 'bg-[#f6f7f9] text-zinc-900'}`}>
      <BottomNav
        activeTab={activeTab}
        onSelect={setActiveTab}
        savedCount={userState.savedVideos.length}
        darkMode={userState.darkMode}
      />

      {/* Mobile Top Brand Bar */}
      <header className={`md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 border-b backdrop-blur-lg ${
        userState.darkMode ? 'bg-[#0a0c10]/90 border-white/8' : 'bg-white/90 border-zinc-200'
      }`}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#ff4f5e] to-[#ff7b54] flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-4 h-4 text-white" fill="currentColor">
              <path d="M8 5.14v14l11-7-11-7z" />
            </svg>
          </div>
          <span className="font-bold text-sm tracking-tight">YouTune AI</span>
        </div>
        <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
          health?.youtubeConfigured
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
            : 'border-amber-500/30 bg-amber-500/10 text-amber-400'
        }`}>
          {health?.youtubeConfigured ? 'API Live' : 'Setup Needed'}
        </span>
      </header>

      {/* Main Content */}
      <main className="md:pl-56 pb-24 md:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          {activeTab === 'home' && (
            <HomePage
              darkMode={userState.darkMode}
              displayName={userState.displayName}
              preferences={userState.preferences}
              health={health}
              checkingHealth={checkingHealth}
              onRecheckHealth={checkHealth}
              onEditInterests={() => setOnboardingOpen(true)}
              onOpenVideo={handleOpenVideo}
              onLike={handleLike}
              onDislike={handleDislike}
              onWatched={handleWatched}
              onSave={handleSave}
              onBlockTopic={handleBlockTopic}
              onOpenSearch={(prompt) => {
                if (prompt) setSearchSeed(prompt);
                setActiveTab('search');
              }}
            />
          )}

          {activeTab === 'discover' && (
            <DiscoverPage
              darkMode={userState.darkMode}
              preferences={userState.preferences}
              health={health}
              checkingHealth={checkingHealth}
              onRecheckHealth={checkHealth}
              onOpenVideo={handleOpenVideo}
              onLike={handleLike}
              onDislike={handleDislike}
              onWatched={handleWatched}
              onSave={handleSave}
              onBlockTopic={handleBlockTopic}
            />
          )}

          {activeTab === 'search' && (
            <SearchPage
              darkMode={userState.darkMode}
              initialQuery={searchSeed}
              preferences={userState.preferences}
              health={health}
              checkingHealth={checkingHealth}
              onRecheckHealth={checkHealth}
              onSaveSearch={handleSaveSearch}
              onOpenVideo={handleOpenVideo}
              onLike={handleLike}
              onDislike={handleDislike}
              onWatched={handleWatched}
              onSave={handleSave}
              onBlockTopic={handleBlockTopic}
            />
          )}

          {activeTab === 'watchlist' && (
            <WatchlistPage
              darkMode={userState.darkMode}
              savedVideos={userState.savedVideos}
              playlists={userState.playlists}
              onCreatePlaylist={(name) => {
                setUserState((prev) => ({
                  ...prev,
                  playlists: [
                    ...prev.playlists,
                    { id: `pl-${Date.now()}`, name, videoIds: [], createdAt: new Date().toISOString() },
                  ],
                }));
                showToast(`Created playlist "${name}"`);
              }}
              onDeletePlaylist={(id) =>
                setUserState((prev) => ({ ...prev, playlists: prev.playlists.filter((p) => p.id !== id) }))
              }
              onRemoveVideo={(videoId) =>
                setUserState((prev) => ({
                  ...prev,
                  savedVideos: prev.savedVideos.filter((v) => v.id !== videoId),
                  preferences: {
                    ...prev.preferences,
                    savedVideoIds: prev.preferences.savedVideoIds.filter((id) => id !== videoId),
                  },
                  playlists: prev.playlists.map((p) => ({
                    ...p,
                    videoIds: p.videoIds.filter((id) => id !== videoId),
                  })),
                }))
              }
              onToggleWatched={(videoId) =>
                setUserState((prev) => ({
                  ...prev,
                  savedVideos: prev.savedVideos.map((v) =>
                    v.id === videoId ? { ...v, watched: !v.watched } : v
                  ),
                }))
              }
              onTogglePlaylistVideo={(plId, vId) => handleTogglePlaylistVideo(plId, vId)}
            />
          )}

          {activeTab === 'profile' && (
            <ProfilePage
              state={userState}
              userEmail={userEmail}
              onToggleDarkMode={() => setUserState((p) => ({ ...p, darkMode: !p.darkMode }))}
              onOpenAuth={() => setAuthOpen(true)}
              onSignOut={handleSignOut}
              onUpdatePrefs={updatePrefs}
              onResetWeights={() => {
                updatePrefs({ weights: { ...DEFAULT_WEIGHTS } });
                showToast('Scoring weights reset to defaults.');
              }}
              onResetPreferences={() => {
                const fresh = clearAllLocalData();
                setUserState((prev) => ({
                  ...fresh,
                  savedVideos: prev.savedVideos,
                  playlists: prev.playlists,
                  onboardingCompleted: true,
                }));
                showToast('Recommendation preferences reset.');
              }}
              onExportData={() => exportUserDataJson(userState)}
              onDeleteAllData={handleDeleteAllData}
              onOpenOnboarding={() => setOnboardingOpen(true)}
            />
          )}
        </div>
      </main>

      {/* Modals */}
      <VideoDetailModal
        video={selectedVideo}
        darkMode={userState.darkMode}
        isLiked={selectedVideo ? userState.preferences.likedVideoIds.includes(selectedVideo.id) : false}
        isSaved={selectedVideo ? userState.preferences.savedVideoIds.includes(selectedVideo.id) : false}
        isWatched={selectedVideo ? userState.preferences.watchedVideoIds.includes(selectedVideo.id) : false}
        playlists={userState.playlists}
        onClose={() => setSelectedVideo(null)}
        onLike={handleLike}
        onDislike={handleDislike}
        onWatched={handleWatched}
        onSave={handleSave}
        onBlockTopic={handleBlockTopic}
        onTogglePlaylistVideo={(plId, v) => handleTogglePlaylistVideo(plId, v.id, v)}
      />

      <OnboardingModal
        open={onboardingOpen}
        initial={userState.preferences}
        displayName={userState.displayName}
        onComplete={(name, prefs) => {
          setUserState((prev) => ({
            ...prev,
            displayName: name,
            onboardingCompleted: true,
            preferences: prefs,
          }));
          setOnboardingOpen(false);
          showToast('Your personalized profile is ready!');
        }}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSignedIn={(email) => {
          setUserEmail(email);
          showToast(`Signed in as ${email}`);
        }}
      />

      <InstallPromptBanner />

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-zinc-900 border border-white/15 text-white text-xs font-medium shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
