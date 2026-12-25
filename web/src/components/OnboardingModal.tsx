import { Check, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { CATEGORIES, DURATION_OPTIONS, LANGUAGES, SUGGESTED_CREATORS } from '../data/catalog';
import type { ContentStyle, DurationPref, UserPreferences } from '../types';

interface OnboardingModalProps {
  open: boolean;
  initial: UserPreferences;
  displayName: string;
  onComplete: (name: string, prefs: UserPreferences) => void;
}

export function OnboardingModal({ open, initial, displayName, onComplete }: OnboardingModalProps) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState(displayName === 'Explorer' ? '' : displayName);
  const [interests, setInterests] = useState<string[]>(initial.interests);
  const [channels, setChannels] = useState<string[]>(initial.favoriteChannels);
  const [customChannel, setCustomChannel] = useState('');
  const [languages, setLanguages] = useState<string[]>(initial.languages);
  const [duration, setDuration] = useState<DurationPref>(initial.durationPreference);
  const [dislikes, setDislikes] = useState<string[]>(initial.dislikedTopics);
  const [dislikeInput, setDislikeInput] = useState('');
  const [contentStyle, setContentStyle] = useState<ContentStyle>(initial.contentStyle);

  if (!open) return null;

  const toggle = (list: string[], val: string, setter: (v: string[]) => void) => {
    setter(list.includes(val) ? list.filter((i) => i !== val) : [...list, val]);
  };

  const addCustomChannel = () => {
    const clean = customChannel.trim();
    if (clean && !channels.includes(clean)) setChannels([...channels, clean]);
    setCustomChannel('');
  };

  const addDislike = () => {
    const clean = dislikeInput.trim();
    if (clean && !dislikes.includes(clean)) setDislikes([...dislikes, clean]);
    setDislikeInput('');
  };

  const finish = () => {
    onComplete(name.trim() || 'Explorer', {
      ...initial,
      interests: interests.length ? interests : ['Science', 'History'],
      categories: interests.length ? interests : ['Documentaries'],
      favoriteChannels: channels,
      languages: languages.length ? languages : ['en'],
      durationPreference: duration,
      dislikedTopics: dislikes,
      contentStyle,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4">
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto scrollbar-none rounded-3xl border border-white/10 bg-[#12161f] text-zinc-100 p-5 sm:p-7 space-y-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#ff4f5e] to-[#ff7b54] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="font-bold text-base leading-tight">Tune Your YouTune AI</h2>
              <p className="text-xs text-zinc-400">Your interests. Your videos. Your world.</p>
            </div>
          </div>
          <span className="text-xs font-semibold text-zinc-400">Step {step + 1} / 3</span>
        </div>

        {/* Step Progress */}
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? 'bg-[#ff4f5e]' : 'bg-white/10'}`} />
          ))}
        </div>

        {step === 0 && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="onb-name" className="text-xs font-semibold text-zinc-300">What should we call you? (Optional)</label>
              <input
                id="onb-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Bilal, Sara, Alex"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-[#ff4f5e]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Pick your favourite topics &amp; categories</h3>
                <span className="text-xs text-[#ff4f5e] font-semibold">{interests.length} selected</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => {
                  const active = interests.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggle(interests, cat, setInterests)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer flex items-center gap-1 ${
                        active
                          ? 'bg-[#ff4f5e] border-[#ff4f5e] text-white'
                          : 'bg-white/[0.04] border-white/10 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Favourite YouTube creators</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customChannel}
                  onChange={(e) => setCustomChannel(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addCustomChannel()}
                  placeholder="Add any channel name..."
                  className="flex-1 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs focus:outline-none focus:border-[#ff4f5e]"
                />
                <button type="button" onClick={addCustomChannel} className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer">
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Array.from(new Set([...channels, ...SUGGESTED_CREATORS])).map((ch) => {
                  const active = channels.includes(ch);
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => toggle(channels, ch, setChannels)}
                      className={`px-2.5 py-1 rounded-full text-xs border transition cursor-pointer ${
                        active
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                          : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {ch}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Preferred languages</h3>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map((l) => {
                  const active = languages.includes(l.code);
                  return (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => toggle(languages, l.code, setLanguages)}
                      className={`px-3 py-1.5 rounded-full text-xs border transition cursor-pointer ${
                        active ? 'bg-[#ff4f5e] border-[#ff4f5e] text-white' : 'bg-white/[0.04] border-white/10 text-zinc-300'
                      }`}
                    >
                      {l.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Preferred video duration</h3>
              <div className="grid grid-cols-2 gap-2">
                {DURATION_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDuration(opt.value)}
                    className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                      duration === opt.value
                        ? 'border-[#ff4f5e] bg-[#ff4f5e]/14'
                        : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Learning vs. Entertainment vibe</h3>
              <div className="grid grid-cols-3 gap-2 text-xs">
                {(['balanced', 'educational', 'entertainment'] as ContentStyle[]).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setContentStyle(style)}
                    className={`py-2.5 rounded-xl border font-medium capitalize transition cursor-pointer ${
                      contentStyle === style
                        ? 'border-[#ff4f5e] bg-[#ff4f5e]/14 text-white'
                        : 'border-white/10 bg-white/[0.03] text-zinc-400'
                    }`}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Topics you dislike / want excluded</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={dislikeInput}
                  onChange={(e) => setDislikeInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addDislike()}
                  placeholder="e.g., prank, clickbait, drama, horror"
                  className="flex-1 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs focus:outline-none focus:border-[#ff4f5e]"
                />
                <button type="button" onClick={addDislike} className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer">
                  Exclude
                </button>
              </div>
              {dislikes.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {dislikes.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDislikes(dislikes.filter((x) => x !== d))}
                      className="px-2.5 py-1 rounded-full text-xs bg-rose-500/15 border border-rose-500/35 text-rose-300 cursor-pointer"
                    >
                      {d} ×
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="flex items-center justify-between pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={() => (step === 0 ? finish() : setStep(step - 1))}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
          >
            {step === 0 ? 'Skip for now' : <><ChevronLeft className="w-4 h-4" /> Back</>}
          </button>

          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="inline-flex items-center gap-1 px-5 py-2.5 rounded-xl bg-[#ff4f5e] hover:bg-[#ff6673] text-white text-xs font-semibold cursor-pointer"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={finish}
              className="px-5 py-2.5 rounded-xl bg-[#ff4f5e] hover:bg-[#ff6673] text-white text-xs font-semibold cursor-pointer"
            >
              Launch My Feed
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
