export const CATEGORIES = [
  'Anime',
  'Gaming',
  'Roblox',
  'Technology',
  'Science',
  'History',
  'Geography',
  'Mystery',
  'Documentaries',
  'Movies and TV shows',
  'Psychology',
  'Space',
  'Facts and discoveries',
  'Education',
  'Comedy',
  'Adventure',
  'Travel vlogs',
] as const;

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ur', label: 'Urdu' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ja', label: 'Japanese' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'ar', label: 'Arabic' },
  { code: 'ko', label: 'Korean' },
];

export const REGIONS = [
  { code: 'PK', label: 'Pakistan' },
  { code: 'US', label: 'United States' },
  { code: 'GB', label: 'United Kingdom' },
  { code: 'JP', label: 'Japan' },
  { code: 'KR', label: 'South Korea' },
  { code: 'DE', label: 'Germany' },
  { code: 'IN', label: 'India' },
  { code: 'CA', label: 'Canada' },
  { code: 'AU', label: 'Australia' },
  { code: 'BR', label: 'Brazil' },
];

export const DURATION_OPTIONS = [
  { value: 'any', label: 'Any length', desc: 'Short clips to long deep dives' },
  { value: 'short', label: 'Short', desc: 'Under 4 minutes' },
  { value: 'medium', label: 'Medium', desc: '4–20 minutes' },
  { value: 'long', label: 'Long', desc: 'Over 20 minutes' },
] as const;

export const SUGGESTED_CREATORS = [
  'Kurzgesagt',
  'Veritasium',
  'Johnny Harris',
  'LEMMiNO',
  'MKBHD',
  'Yes Theory',
  'RealLifeLore',
  'Gigguk',
  '3Blue1Brown',
  'KreekCraft',
  'Bald and Bankrupt',
  'Fern',
];

export const EXAMPLE_PROMPTS = [
  'Recommend interesting videos about ancient civilizations, mysteries and lost cities',
  'Travel vlogs or documentaries on city underworld behind the scenes',
  'Anime world-building essays and storytelling breakdowns',
  'Short mind-blowing space discoveries and James Webb telescope facts',
];

export const DEFAULT_WEIGHTS = {
  interest: 30,
  similarity: 20,
  creator: 15,
  language: 10,
  duration: 10,
  feedback: 15,
};
