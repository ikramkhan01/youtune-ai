import { Bookmark, CheckCircle2, ExternalLink, FolderPlus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { decodeHtmlEntities } from '../lib/format';
import type { Playlist, SavedVideo } from '../types';

interface WatchlistPageProps {
  darkMode: boolean;
  savedVideos: SavedVideo[];
  playlists: Playlist[];
  onCreatePlaylist: (name: string) => void;
  onDeletePlaylist: (id: string) => void;
  onRemoveVideo: (videoId: string) => void;
  onToggleWatched: (videoId: string) => void;
  onTogglePlaylistVideo: (playlistId: string, videoId: string) => void;
}

export function WatchlistPage({
  darkMode,
  savedVideos,
  playlists,
  onCreatePlaylist,
  onDeletePlaylist,
  onRemoveVideo,
  onToggleWatched,
  onTogglePlaylistVideo,
}: WatchlistPageProps) {
  const [selectedPlaylist, setSelectedPlaylist] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [newPlaylistName, setNewPlaylistName] = useState('');

  const topics = Array.from(new Set(savedVideos.map((v) => v.topic || 'General')));
  const activePlaylist = playlists.find((p) => p.id === selectedPlaylist);

  const filtered = savedVideos.filter((v) => {
    if (selectedPlaylist !== 'all' && activePlaylist && !activePlaylist.videoIds.includes(v.id)) return false;
    if (selectedTopic !== 'all' && (v.topic || 'General') !== selectedTopic) return false;
    return true;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlaylistName.trim();
    if (!trimmed) return;
    onCreatePlaylist(trimmed);
    setNewPlaylistName('');
  };

  const card = darkMode ? 'bg-[#12161f] border-white/10' : 'bg-white border-zinc-200';
  const muted = darkMode ? 'text-zinc-400' : 'text-zinc-500';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Watchlist &amp; Playlists</h1>
        <p className={`text-xs mt-1 ${muted}`}>
          Save videos, organize them by topic or custom playlist, and track what you've already watched.
        </p>
      </div>

      {/* Create Playlist */}
      <form onSubmit={handleCreate} className={`rounded-2xl border p-4 flex gap-2 ${card}`}>
        <input
          type="text"
          value={newPlaylistName}
          onChange={(e) => setNewPlaylistName(e.target.value)}
          placeholder="Create a custom playlist (e.g., Late Night Documentaries)..."
          className={`flex-1 px-3.5 py-2 rounded-xl border text-xs focus:outline-none focus:border-[#ff4f5e] ${
            darkMode ? 'bg-white/[0.04] border-white/10 text-zinc-100' : 'bg-zinc-50 border-zinc-300 text-zinc-900'
          }`}
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#ff4f5e] hover:bg-[#ff6673] text-white text-xs font-semibold cursor-pointer shrink-0"
        >
          <FolderPlus className="w-3.5 h-3.5" /> Create
        </button>
      </form>

      {/* Playlist Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedPlaylist('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
            selectedPlaylist === 'all' ? 'bg-[#ff4f5e] border-[#ff4f5e] text-white' : `${card} ${muted}`
          }`}
        >
          All Saved ({savedVideos.length})
        </button>
        {playlists.map((pl) => (
          <div key={pl.id} className="inline-flex items-center">
            <button
              type="button"
              onClick={() => setSelectedPlaylist(pl.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${
                selectedPlaylist === pl.id ? 'bg-[#ff4f5e] border-[#ff4f5e] text-white' : `${card} ${muted}`
              }`}
            >
              {pl.name} ({pl.videoIds.length})
            </button>
            {pl.id !== 'default-watch-later' && (
              <button
                type="button"
                onClick={() => {
                  onDeletePlaylist(pl.id);
                  if (selectedPlaylist === pl.id) setSelectedPlaylist('all');
                }}
                aria-label={`Delete playlist ${pl.name}`}
                className={`ml-1 p-1 rounded-full hover:text-rose-400 cursor-pointer ${muted}`}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Topic Filter */}
      {topics.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none text-xs">
          <span className={muted}>Topic:</span>
          {['all', ...topics].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSelectedTopic(t)}
              className={`px-2.5 py-1 rounded-lg border capitalize cursor-pointer ${
                selectedTopic === t ? 'border-[#ff4f5e] text-[#ff4f5e] bg-[#ff4f5e]/10' : `${card} ${muted}`
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      {/* Saved List */}
      {filtered.length === 0 ? (
        <div className={`rounded-2xl border p-10 text-center space-y-2 ${card}`}>
          <Bookmark className={`w-8 h-8 mx-auto ${muted}`} />
          <div className="font-semibold text-sm">No saved videos yet</div>
          <p className={`text-xs max-w-sm mx-auto ${muted}`}>
            Tap the bookmark icon on any video from Home, Discover, or Search to save it here for later.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((v) => (
            <div key={v.id} className={`rounded-2xl border overflow-hidden flex gap-3 p-3 ${card}`}>
              <a
                href={v.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="relative w-32 sm:w-36 aspect-video rounded-xl overflow-hidden bg-black shrink-0"
              >
                <img src={v.thumbnail} alt={decodeHtmlEntities(v.title)} loading="lazy" className="w-full h-full object-cover" />
                {v.durationFormatted && (
                  <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 text-white text-[10px] font-semibold">
                    {v.durationFormatted}
                  </span>
                )}
              </a>
              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                <div>
                  <h3 className={`text-xs sm:text-sm font-semibold line-clamp-2 ${v.watched ? 'line-through opacity-60' : ''}`}>
                    {decodeHtmlEntities(v.title)}
                  </h3>
                  <p className={`text-[11px] truncate mt-0.5 ${muted}`}>
                    {decodeHtmlEntities(v.channelTitle)} · {v.topic || 'General'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleWatched(v.id)}
                      className={`p-1 rounded-lg border cursor-pointer ${
                        v.watched ? 'border-emerald-500/40 text-emerald-400 bg-emerald-500/15' : `${card} ${muted}`
                      }`}
                      title="Mark as watched"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                    {selectedPlaylist !== 'all' && (
                      <button
                        type="button"
                        onClick={() => onTogglePlaylistVideo(selectedPlaylist, v.id)}
                        className={`px-2 py-1 rounded-lg text-[10px] border cursor-pointer ${card} ${muted}`}
                      >
                        Remove from list
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemoveVideo(v.id)}
                      className={`p-1 rounded-lg border hover:text-rose-400 cursor-pointer ${card} ${muted}`}
                      title="Remove saved video"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <a
                    href={v.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#ff4f5e]"
                  >
                    YouTube <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
