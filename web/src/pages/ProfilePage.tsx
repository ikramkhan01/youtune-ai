import {
  Download,
  ExternalLink,
  LogIn,
  LogOut,
  Moon,
  RotateCcw,
  Sliders,
  Sun,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { CATEGORIES, DEFAULT_WEIGHTS, DURATION_OPTIONS } from '../data/catalog';
import { decodeHtmlEntities } from '../lib/format';
import type { DurationPref, LocalUserState, ScoringWeights } from '../types';

interface ProfilePageProps {
  state: LocalUserState;
  userEmail: string | null;
  onToggleDarkMode: () => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onUpdatePrefs: (patch: Partial<LocalUserState['preferences']>) => void;
  onResetWeights: () => void;
  onResetPreferences: () => void;
  onExportData: () => void;
  onDeleteAllData: () => void;
  onOpenOnboarding: () => void;
}

const WEIGHT_LABELS: Array<{ key: keyof ScoringWeights; label: string }> = [
  { key: 'interest', label: 'Interest Match' },
  { key: 'similarity', label: 'Topic Similarity' },
  { key: 'creator', label: 'Creator Preference' },
  { key: 'language', label: 'Language Match' },
  { key: 'duration', label: 'Duration Preference' },
  { key: 'feedback', label: 'User Feedback & Quality' },
];

export function ProfilePage({
  state,
  userEmail,
  onToggleDarkMode,
  onOpenAuth,
  onSignOut,
  onUpdatePrefs,
  onResetWeights,
  onResetPreferences,
  onExportData,
  onDeleteAllData,
  onOpenOnboarding,
}: ProfilePageProps) {
  const [channelInput, setChannelInput] = useState('');
  const [blockInput, setBlockInput] = useState('');
  const { darkMode, preferences } = state;

  const card = darkMode ? 'bg-[#12161f] border-white/10' : 'bg-white border-zinc-200';
  const muted = darkMode ? 'text-zinc-400' : 'text-zinc-500';
  const totalWeight = Object.values(preferences.weights).reduce((a, b) => a + b, 0);

  const toggleInterest = (cat: string) => {
    const next = preferences.interests.includes(cat)
      ? preferences.interests.filter((x) => x !== cat)
      : [...preferences.interests, cat];
    onUpdatePrefs({ interests: next, categories: next });
  };

  const addChannel = () => {
    const clean = channelInput.trim();
    if (clean && !preferences.favoriteChannels.includes(clean)) {
      onUpdatePrefs({ favoriteChannels: [...preferences.favoriteChannels, clean] });
    }
    setChannelInput('');
  };

  const addBlocked = () => {
    const clean = blockInput.trim();
    if (clean && !preferences.blockedTopics.includes(clean)) {
      onUpdatePrefs({ blockedTopics: [...preferences.blockedTopics, clean] });
    }
    setBlockInput('');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Header / Account */}
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${card}`}>
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{state.displayName}</h1>
          <p className={`text-xs ${muted}`}>
            {userEmail ? `Signed in as ${userEmail}` : 'Local browser profile · No private YouTube history accessed'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleDarkMode}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${card}`}
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {darkMode ? 'Light' : 'Dark'}
          </button>
          <button
            type="button"
            onClick={onOpenOnboarding}
            className={`px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${card}`}
          >
            Re-run Onboarding
          </button>
          {userEmail ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ff4f5e] hover:bg-[#ff6673] text-white text-xs font-semibold cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" /> Sign In
            </button>
          )}
        </div>
      </div>

      {/* Selected Interests */}
      <div className={`rounded-2xl border p-5 space-y-3 ${card}`}>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">Selected Interests &amp; Categories</h2>
          <span className={`text-xs ${muted}`}>{preferences.interests.length} selected</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => {
            const on = preferences.interests.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => toggleInterest(cat)}
                className={`px-3 py-1.5 rounded-full text-xs border transition cursor-pointer ${
                  on
                    ? 'bg-[#ff4f5e] border-[#ff4f5e] text-white font-semibold'
                    : darkMode
                    ? 'bg-white/[0.03] border-white/10 text-zinc-300'
                    : 'bg-zinc-50 border-zinc-300 text-zinc-700'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Favourite Channels & Duration */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className={`rounded-2xl border p-5 space-y-3 ${card}`}>
          <h2 className="text-sm font-bold">Favourite Channels</h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={channelInput}
              onChange={(e) => setChannelInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addChannel()}
              placeholder="Channel name (e.g., Kurzgesagt)"
              className={`flex-1 px-3 py-2 rounded-xl border text-xs ${darkMode ? 'bg-white/[0.04] border-white/10' : 'bg-zinc-50 border-zinc-300'}`}
            />
            <button type="button" onClick={addChannel} className="px-3.5 py-2 rounded-xl bg-[#ff4f5e] text-white text-xs font-semibold cursor-pointer">
              Add
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {preferences.favoriteChannels.length === 0 ? (
              <p className={`text-xs ${muted}`}>No favourite channels added yet.</p>
            ) : (
              preferences.favoriteChannels.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => onUpdatePrefs({ favoriteChannels: preferences.favoriteChannels.filter((x) => x !== ch) })}
                  className="px-2.5 py-1 rounded-full text-xs bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 cursor-pointer"
                >
                  {ch} ×
                </button>
              ))
            )}
          </div>
        </div>

        <div className={`rounded-2xl border p-5 space-y-3 ${card}`}>
          <h2 className="text-sm font-bold">Preferred Duration &amp; Style</h2>
          <select
            value={preferences.durationPreference}
            onChange={(e) => onUpdatePrefs({ durationPreference: e.target.value as DurationPref })}
            className={`w-full px-3 py-2 rounded-xl border text-xs ${darkMode ? 'bg-white/[0.04] border-white/10' : 'bg-zinc-50 border-zinc-300'}`}
          >
            {DURATION_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label} — {o.desc}</option>)}
          </select>
          <div className="grid grid-cols-3 gap-1.5 text-xs">
            {(['balanced', 'educational', 'entertainment'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onUpdatePrefs({ contentStyle: s })}
                className={`py-2 rounded-xl border capitalize cursor-pointer ${
                  preferences.contentStyle === s ? 'bg-[#ff4f5e] border-[#ff4f5e] text-white font-semibold' : `${card} ${muted}`
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Configurable Recommendation Algorithm Weights */}
      <div className={`rounded-2xl border p-5 space-y-4 ${card}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-[#ff4f5e]" /> Recommendation Scoring Weights
            </h2>
            <p className={`text-xs ${muted}`}>
              Weights normalize automatically to 100% (currently {totalWeight}% raw). Popularity alone never overrides your preferences.
            </p>
          </div>
          <button type="button" onClick={onResetWeights} className={`inline-flex items-center gap-1 text-xs hover:text-[#ff4f5e] cursor-pointer ${muted}`}>
            <RotateCcw className="w-3.5 h-3.5" /> Default ({DEFAULT_WEIGHTS.interest}/{DEFAULT_WEIGHTS.similarity}/...)
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {WEIGHT_LABELS.map(({ key, label }) => {
            const pct = totalWeight > 0 ? Math.round((preferences.weights[key] / totalWeight) * 100) : 0;
            return (
              <label key={key} className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium">{label}</span>
                  <span className="text-[#ff4f5e] font-bold tabular-nums">{pct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={60}
                  value={preferences.weights[key]}
                  onChange={(e) =>
                    onUpdatePrefs({
                      weights: { ...preferences.weights, [key]: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-[#ff4f5e]"
                />
              </label>
            );
          })}
        </div>
      </div>

      {/* Content Exclusions */}
      <div className={`rounded-2xl border p-5 space-y-3 ${card}`}>
        <h2 className="text-sm font-bold">Content Exclusions &amp; Blocked Topics</h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={blockInput}
            onChange={(e) => setBlockInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addBlocked()}
            placeholder="Block a keyword or topic (e.g., prank, clickbait)"
            className={`flex-1 px-3 py-2 rounded-xl border text-xs ${darkMode ? 'bg-white/[0.04] border-white/10' : 'bg-zinc-50 border-zinc-300'}`}
          />
          <button type="button" onClick={addBlocked} className="px-3.5 py-2 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/35 text-xs font-semibold cursor-pointer">
            Block
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[...preferences.dislikedTopics, ...preferences.blockedTopics].length === 0 ? (
            <p className={`text-xs ${muted}`}>No exclusions yet.</p>
          ) : (
            Array.from(new Set([...preferences.dislikedTopics, ...preferences.blockedTopics])).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() =>
                  onUpdatePrefs({
                    dislikedTopics: preferences.dislikedTopics.filter((x) => x !== t),
                    blockedTopics: preferences.blockedTopics.filter((x) => x !== t),
                  })
                }
                className="px-2.5 py-1 rounded-full text-xs bg-rose-500/15 border border-rose-500/30 text-rose-300 cursor-pointer"
              >
                {t} ×
              </button>
            ))
          )}
        </div>
      </div>

      {/* Recently Viewed Recommendations */}
      {state.recentlyViewed.length > 0 && (
        <div className={`rounded-2xl border p-5 space-y-3 ${card}`}>
          <h2 className="text-sm font-bold">Recently Viewed Recommendations</h2>
          <div className="space-y-2">
            {state.recentlyViewed.slice(0, 6).map((r) => (
              <a
                key={r.id}
                href={r.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center justify-between gap-3 p-2 rounded-xl border hover:border-[#ff4f5e]/50 transition ${darkMode ? 'bg-white/[0.02] border-white/8' : 'bg-zinc-50 border-zinc-200'}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img src={r.thumbnail} alt="" loading="lazy" className="w-16 aspect-video rounded-lg object-cover shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{decodeHtmlEntities(r.title)}</div>
                    <div className={`text-[11px] truncate ${muted}`}>{decodeHtmlEntities(r.channelTitle)}</div>
                  </div>
                </div>
                <ExternalLink className={`w-3.5 h-3.5 shrink-0 ${muted}`} />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Privacy & Data Controls */}
      <div className={`rounded-2xl border p-5 space-y-3 ${card}`}>
        <h2 className="text-sm font-bold">Privacy, Export &amp; Account Deletion</h2>
        <p className={`text-xs ${muted}`}>
          You own your data. Export a JSON copy, reset recommendations, or permanently delete all saved data at any time.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onExportData} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium cursor-pointer ${card}`}>
            <Download className="w-3.5 h-3.5" /> Export My Data
          </button>
          <button type="button" onClick={onResetPreferences} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium cursor-pointer ${card}`}>
            <RotateCcw className="w-3.5 h-3.5" /> Reset Preferences
          </button>
          <button
            type="button"
            onClick={() => {
              if (confirm('Delete all saved videos, playlists, feedback, and profile data from YouTune AI?')) {
                onDeleteAllData();
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600/20 border border-rose-500/40 text-rose-400 hover:bg-rose-600 hover:text-white text-xs font-semibold transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete All Data
          </button>
        </div>
      </div>
    </div>
  );
}
