import {
  Ban,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ExternalLink,
  ListPlus,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { decodeHtmlEntities, formatCompactNumber, formatRelativeDate } from '../lib/format';
import type { Playlist, ScoredVideo } from '../types';

interface VideoDetailModalProps {
  video: ScoredVideo | null;
  darkMode: boolean;
  isLiked: boolean;
  isSaved: boolean;
  isWatched: boolean;
  playlists: Playlist[];
  onClose: () => void;
  onLike: (v: ScoredVideo) => void;
  onDislike: (v: ScoredVideo) => void;
  onWatched: (v: ScoredVideo) => void;
  onSave: (v: ScoredVideo) => void;
  onBlockTopic: (v: ScoredVideo) => void;
  onTogglePlaylistVideo: (playlistId: string, v: ScoredVideo) => void;
}

const SCORE_ROWS = [
  { key: 'interest', label: 'Interest Match', weight: '30%', color: 'bg-[#ff4f5e]' },
  { key: 'similarity', label: 'Topic Similarity', weight: '20%', color: 'bg-sky-400' },
  { key: 'creator', label: 'Creator Preference', weight: '15%', color: 'bg-amber-400' },
  { key: 'language', label: 'Language Match', weight: '10%', color: 'bg-emerald-400' },
  { key: 'duration', label: 'Duration Fit', weight: '10%', color: 'bg-teal-400' },
  { key: 'feedback', label: 'Feedback & Quality Ratio', weight: '15%', color: 'bg-rose-300' },
] as const;

export function VideoDetailModal({
  video,
  darkMode,
  isLiked,
  isSaved,
  isWatched,
  playlists,
  onClose,
  onLike,
  onDislike,
  onWatched,
  onSave,
  onBlockTopic,
  onTogglePlaylistVideo,
}: VideoDetailModalProps) {
  if (!video) return null;

  const panel = darkMode ? 'bg-[#12161f] border-white/10 text-zinc-100' : 'bg-white border-zinc-200 text-zinc-900';
  const muted = darkMode ? 'text-zinc-400' : 'text-zinc-500';
  const subCard = darkMode ? 'bg-white/[0.04] border-white/8' : 'bg-zinc-50 border-zinc-200';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className={`relative w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto scrollbar-none rounded-t-3xl sm:rounded-2xl border ${panel}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close video details"
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Hero Thumbnail */}
        <div className="relative aspect-video w-full bg-black">
          <img
            src={video.thumbnailHigh || video.thumbnail}
            alt={decodeHtmlEntities(video.title)}
            className="w-full h-full object-cover"
          />
          {video.durationFormatted && (
            <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-md bg-black/80 text-white text-xs font-semibold tabular-nums">
              {video.durationFormatted}
            </span>
          )}
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-semibold">
                {video.score}% match score
              </span>
              {video.matchedCategory && (
                <span className={`px-2 py-0.5 rounded-full border ${subCard}`}>{video.matchedCategory}</span>
              )}
              {video.isHiddenGem && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-semibold">
                  Hidden Gem
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold leading-snug">{decodeHtmlEntities(video.title)}</h2>
            <p className={`text-xs ${muted}`}>
              {decodeHtmlEntities(video.channelTitle)} · {formatCompactNumber(video.viewCount)} views ·{' '}
              {formatCompactNumber(video.likeCount)} likes · {formatRelativeDate(video.publishedAt)}
            </p>
          </div>

          {/* Official YouTube Link */}
          <a
            href={video.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#ff4f5e] hover:bg-[#ff6673] text-white font-semibold text-sm transition"
          >
            Open on Official YouTube <ExternalLink className="w-4 h-4" />
          </a>

          {/* Feedback Row */}
          <div className="grid grid-cols-5 gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => onLike(video)}
              className={`flex flex-col items-center gap-1 py-2 rounded-xl border transition cursor-pointer ${
                isLiked ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400' : subCard
              }`}
            >
              <ThumbsUp className="w-4 h-4" /> More Like
            </button>
            <button
              type="button"
              onClick={() => { onDislike(video); onClose(); }}
              className={`flex flex-col items-center gap-1 py-2 rounded-xl border transition cursor-pointer ${subCard}`}
            >
              <ThumbsDown className="w-4 h-4" /> Skip
            </button>
            <button
              type="button"
              onClick={() => onWatched(video)}
              className={`flex flex-col items-center gap-1 py-2 rounded-xl border transition cursor-pointer ${
                isWatched ? 'border-sky-500/50 bg-sky-500/15 text-sky-400' : subCard
              }`}
            >
              <CheckCircle2 className="w-4 h-4" /> Watched
            </button>
            <button
              type="button"
              onClick={() => onSave(video)}
              className={`flex flex-col items-center gap-1 py-2 rounded-xl border transition cursor-pointer ${
                isSaved ? 'border-[#ff4f5e]/50 bg-[#ff4f5e]/15 text-[#ff4f5e]' : subCard
              }`}
            >
              {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
              {isSaved ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => { onBlockTopic(video); onClose(); }}
              className={`flex flex-col items-center gap-1 py-2 rounded-xl border transition cursor-pointer ${subCard}`}
            >
              <Ban className="w-4 h-4" /> Block
            </button>
          </div>

          {/* Transparent Score Breakdown */}
          <div className={`rounded-xl border p-3.5 space-y-2.5 ${subCard}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider">Why YouTune AI Recommended This</h3>
              <span className="text-xs font-semibold text-emerald-400">{video.score}/100</span>
            </div>
            <p className={`text-xs ${muted}`}>{video.reason}</p>
            <div className="space-y-1.5 pt-1">
              {SCORE_ROWS.map((row) => {
                const val = video.breakdown[row.key];
                return (
                  <div key={row.key} className="space-y-0.5 text-[11px]">
                    <div className="flex justify-between">
                      <span className={muted}>
                        {row.label} <span className="opacity-70">({row.weight})</span>
                      </span>
                      <span className="font-semibold tabular-nums">{val}%</span>
                    </div>
                    <div className={`h-1.5 rounded-full overflow-hidden ${darkMode ? 'bg-white/10' : 'bg-zinc-200'}`}>
                      <div className={`h-full rounded-full ${row.color}`} style={{ width: `${val}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Custom Playlists Picker */}
          {playlists.length > 0 && (
            <div className={`rounded-xl border p-3.5 space-y-2 ${subCard}`}>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                <ListPlus className="w-3.5 h-3.5" /> Add to Playlist
              </div>
              <div className="flex flex-wrap gap-1.5">
                {playlists.map((pl) => {
                  const inList = pl.videoIds.includes(video.id);
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => onTogglePlaylistVideo(pl.id, video)}
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
                        inList
                          ? 'bg-[#ff4f5e] border-[#ff4f5e] text-white'
                          : darkMode
                          ? 'border-white/15 hover:border-white/30'
                          : 'border-zinc-300 hover:border-zinc-400'
                      }`}
                    >
                      {inList ? '✓ ' : '+ '}
                      {pl.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Description */}
          {video.description && (
            <div className="space-y-1">
              <h3 className="text-xs font-bold uppercase tracking-wider">Description</h3>
              <p className={`text-xs leading-relaxed whitespace-pre-line line-clamp-6 ${muted}`}>
                {decodeHtmlEntities(video.description)}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
