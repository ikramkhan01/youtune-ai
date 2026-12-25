import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 4000),
  youtubeApiKey: (process.env.YOUTUBE_API_KEY || '').trim(),
  allowedOrigins: (process.env.ALLOWED_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  cacheTtlMs: Math.max(1, Number(process.env.CACHE_TTL_MINUTES || 30)) * 60 * 1000,
};

export function hasYouTubeKey(): boolean {
  return config.youtubeApiKey.length > 10 && !config.youtubeApiKey.startsWith('YOUR_');
}
