import {
  Ban,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ExternalLink,
  Gem,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { decodeHtmlEntities, formatCompactNumber, formatRelativeDate } from '../lib/format';
import type { ScoredVideo } from '../types';

interface VideoCardProps {
  video: ScoredVideo;
  darkMode: boolean;
  isLiked: boolean;
  isSaved: boolean;
  isWatched: boolean;
  onOpen: (v: ScoredVideo) => void;
  onLike: (v: ScoredVideo) => void;
  onDislike: (v: ScoredVideo) => void;
  onWatched: (v: ScoredVideo) => void;
  onSave: (v: ScoredVideo) => void;
  onBlockTopic: (v: ScoredVideo) => void;
}

export function VideoCard({
  video,
  darkMode,
  isLiked,
  isSaved,
  isWatched,
  onOpen,
  onLike,
  onDislike,
  onWatched,
  onSave,
  onBlockTopic,
}: VideoCardProps) {
  const cardCls = darkMode
    ? 'bg-[#12161f] border-white/8 hover:border-white/20'
    : 'bg-white border-zinc-200 hover:border-zinc-300';
  const mutedCls = darkMode ? 'text-zinc-400' : 'text-zinc-500';
  const btnBase = darkMode
    ? 'hover:bg-white/10 text-zinc-400 hover:text-zinc-100'
    : 'hover:bg-zinc-100 text-zinc-500 hover:text-zinc-900';

  return (
    <article className={`group rounded-2xl border overflow-hidden flex flex-col transition-all duration-200 animate-fade-up ${cardCls}`}>
      {/* Thumbnail */}
      <button
        type="button"
        onClick={() => onOpen(video)}
        className="relative aspect-video w-full overflow-hidden bg-zinc-900 text-left cursor-pointer"
      >
        <img
          src={video.thumbnailHigh || video.thumbnail}
          alt={decodeHtmlEntities(video.title)}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {video.durationFormatted && (
          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-md bg-black/80 text-white text-[11px] font-semibold tabular-nums">
            {video.durationFormatted}
          </span>
        )}
        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/75 backdrop-blur-sm text-white text-[11px] font-semibold flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          {video.score}% match
        </span>
        {video.isHiddenGem && (
          <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-amber-500/90 text-black text-[10px] font-bold flex items-center gap-1">
            <Gem className="w-3 h-3" /> Hidden Gem
          </span>
        )}
      </button>

      {/* Content */}
      <div className="p-3.5 flex-1 flex flex-col gap-2">
        <button type="button" onClick={() => onOpen(video)} className="text-left cursor-pointer">
          <h3 className="text-sm font-semibold leading-snug line-clamp-2 group-hover:text-[#ff4f5e] transition-colors">
            {decodeHtmlEntities(video.title)}
          </h3>
        </button>

        <div className={`text-xs flex flex-wrap items-center gap-x-1.5 gap-y-0.5 ${mutedCls}`}>
          <span className="font-medium truncate max-w-[160px]">{decodeHtmlEntities(video.channelTitle)}</span>
          <span>·</span>
          <span>{formatCompactNumber(video.viewCount)} views</span>
          <span>·</span>
          <span>{formatRelativeDate(video.publishedAt)}</span>
        </div>

        {/* Recommendation Reason */}
        <p className={`text-[11px] leading-snug px-2.5 py-1.5 rounded-lg mt-auto ${
          darkMode ? 'bg-white/[0.04] text-zinc-300 border border-white/6' : 'bg-zinc-50 text-zinc-700 border border-zinc-200'
        }`}>
          {video.reason}
        </p>

        {/* Feedback Action Bar */}
        <div className={`flex items-center justify-between gap-1 pt-2 border-t ${darkMode ? 'border-white/8' : 'border-zinc-100'}`}>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => onLike(video)}
              title="More Like This"
              aria-label="More Like This"
              className={`p-1.5 rounded-lg transition cursor-pointer ${isLiked ? 'text-emerald-400 bg-emerald-500/15' : btnBase}`}
            >
              <ThumbsUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDislike(video)}
              title="Not Interested"
              aria-label="Not Interested"
              className={`p-1.5 rounded-lg transition cursor-pointer ${btnBase}`}
            >
              <ThumbsDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onWatched(video)}
              title={isWatched ? 'Marked Watched' : 'Already Watched'}
              aria-label="Already Watched"
              className={`p-1.5 rounded-lg transition cursor-pointer ${isWatched ? 'text-sky-400 bg-sky-500/15' : btnBase}`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onSave(video)}
              title={isSaved ? 'Remove from Watchlist' : 'Save For Later'}
              aria-label="Save For Later"
              className={`p-1.5 rounded-lg transition cursor-pointer ${isSaved ? 'text-[#ff4f5e] bg-[#ff4f5e]/15' : btnBase}`}
            >
              {isSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => onBlockTopic(video)}
              title="Block This Topic"
              aria-label="Block This Topic"
              className={`p-1.5 rounded-lg transition cursor-pointer ${btnBase}`}
            >
              <Ban className="w-3.5 h-3.5" />
            </button>
          </div>

          <a
            href={video.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#ff4f5e]/14 text-[#ff4f5e] hover:bg-[#ff4f5e] hover:text-white transition"
          >
            Watch <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </article>
  );
}
