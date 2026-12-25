-- ============================================================================
-- YouTune AI — Supabase PostgreSQL Schema & Row-Level Security (RLS)
-- Run this SQL inside your Supabase project's SQL Editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. User Preferences & Onboarding Profile
create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  interests text[] not null default '{}',
  categories text[] not null default '{}',
  favorite_channels text[] not null default '{}',
  languages text[] not null default '{en}',
  duration_preference text not null default 'any'
    check (duration_preference in ('any', 'short', 'medium', 'long')),
  disliked_topics text[] not null default '{}',
  blocked_topics text[] not null default '{}',
  content_style text not null default 'balanced'
    check (content_style in ('balanced', 'educational', 'entertainment')),
  scoring_weights jsonb not null default '{"interest":30,"similarity":20,"creator":15,"language":10,"duration":10,"feedback":15}'::jsonb,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Saved Videos / Watchlist
create table if not exists public.saved_videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id text not null,
  title text not null,
  channel_id text not null,
  channel_title text not null,
  thumbnail text,
  duration_formatted text,
  duration_seconds integer,
  published_at timestamptz,
  topic text,
  youtube_url text not null,
  watched boolean not null default false,
  saved_at timestamptz not null default now(),
  unique (user_id, video_id)
);

-- 3. Custom Playlists
create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  topic text,
  created_at timestamptz not null default now()
);

create table if not exists public.playlist_items (
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id text not null,
  added_at timestamptz not null default now(),
  primary key (playlist_id, video_id)
);

-- 4. Explicit Recommendation Feedback (More Like This / Not Interested / Watched)
create table if not exists public.video_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id text not null,
  feedback_type text not null check (feedback_type in ('like', 'dislike', 'watched')),
  video_title text,
  topic text,
  created_at timestamptz not null default now(),
  unique (user_id, video_id, feedback_type)
);

-- 5. In-App Search History & Recently Viewed Recommendations
create table if not exists public.search_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  query text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.recently_viewed (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id text not null,
  title text not null,
  channel_title text not null,
  thumbnail text,
  youtube_url text not null,
  viewed_at timestamptz not null default now(),
  unique (user_id, video_id)
);

-- Indexes for fast mobile queries
create index if not exists idx_saved_videos_user on public.saved_videos(user_id, saved_at desc);
create index if not exists idx_feedback_user on public.video_feedback(user_id, created_at desc);
create index if not exists idx_search_history_user on public.search_history(user_id, created_at desc);
create index if not exists idx_recently_viewed_user on public.recently_viewed(user_id, viewed_at desc);

-- ============================================================================
-- Enable Row-Level Security (RLS) so users can ONLY access their own data
-- ============================================================================
alter table public.user_profiles enable row level security;
alter table public.saved_videos enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_items enable row level security;
alter table public.video_feedback enable row level security;
alter table public.search_history enable row level security;
alter table public.recently_viewed enable row level security;

create policy "own_profile" on public.user_profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_saved_videos" on public.saved_videos
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_playlists" on public.playlists
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_playlist_items" on public.playlist_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_video_feedback" on public.video_feedback
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_search_history" on public.search_history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_recently_viewed" on public.recently_viewed
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Auto-update updated_at
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_profiles_touch on public.user_profiles;
create trigger trg_user_profiles_touch
  before update on public.user_profiles
  for each row execute function public.touch_updated_at();

-- User-initiated complete data deletion RPC (GDPR / Privacy compliant)
create or replace function public.delete_my_youtune_data()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  delete from public.playlist_items where user_id = auth.uid();
  delete from public.playlists where user_id = auth.uid();
  delete from public.saved_videos where user_id = auth.uid();
  delete from public.video_feedback where user_id = auth.uid();
  delete from public.search_history where user_id = auth.uid();
  delete from public.recently_viewed where user_id = auth.uid();
  delete from public.user_profiles where user_id = auth.uid();
end;
$$;
