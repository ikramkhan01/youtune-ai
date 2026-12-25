import { DEFAULT_WEIGHTS } from '../data/catalog';
import type { LocalUserState } from '../types';

const STORAGE_KEY = 'youtune_ai_state_v1';

export function createDefaultState(): LocalUserState {
  return {
    onboardingCompleted: false,
    displayName: 'Explorer',
    darkMode: true,
    preferences: {
      interests: ['Anime', 'History', 'Mystery', 'Space', 'Travel vlogs'],
      categories: ['Documentaries', 'Science'],
      favoriteChannels: [],
      languages: ['en'],
      durationPreference: 'any',
      dislikedTopics: [],
      blockedTopics: [],
      contentStyle: 'balanced',
      weights: { ...DEFAULT_WEIGHTS },
      likedVideoIds: [],
      dislikedVideoIds: [],
      watchedVideoIds: [],
      savedVideoIds: [],
      likedTerms: [],
      searchHistory: [],
    },
    savedVideos: [],
    playlists: [
      {
        id: 'default-watch-later',
        name: 'Watch Later',
        topic: 'General',
        videoIds: [],
        createdAt: new Date().toISOString(),
      },
    ],
    recentlyViewed: [],
  };
}

export function loadUserState(): LocalUserState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<LocalUserState>;
    const base = createDefaultState();
    return {
      ...base,
      ...parsed,
      preferences: {
        ...base.preferences,
        ...(parsed.preferences || {}),
        weights: {
          ...base.preferences.weights,
          ...(parsed.preferences?.weights || {}),
        },
      },
      savedVideos: Array.isArray(parsed.savedVideos) ? parsed.savedVideos : base.savedVideos,
      playlists: Array.isArray(parsed.playlists) && parsed.playlists.length > 0 ? parsed.playlists : base.playlists,
      recentlyViewed: Array.isArray(parsed.recentlyViewed) ? parsed.recentlyViewed : [],
    };
  } catch {
    return createDefaultState();
  }
}

export function saveUserState(state: LocalUserState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota exceeded or private browsing — fail gracefully
  }
}

export function clearAllLocalData(): LocalUserState {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return createDefaultState();
}

export function exportUserDataJson(state: LocalUserState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `youtune-ai-data-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
