import { Bookmark, Compass, Home, Search, User } from 'lucide-react';
import type { TabId } from '../types';

interface BottomNavProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
  savedCount: number;
  darkMode: boolean;
}

const ITEMS: Array<{ id: TabId; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'watchlist', label: 'Watchlist', icon: Bookmark },
  { id: 'profile', label: 'Profile', icon: User },
];

export function BottomNav({ activeTab, onSelect, savedCount, darkMode }: BottomNavProps) {
  const surface = darkMode
    ? 'bg-[#0d1017]/95 border-white/10'
    : 'bg-white/95 border-zinc-200';

  return (
    <>
      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Primary navigation"
        className={`md:hidden fixed bottom-0 inset-x-0 z-40 border-t backdrop-blur-lg safe-pb ${surface}`}
      >
        <div className="grid grid-cols-5 h-15">
          {ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'text-[#ff4f5e]'
                    : darkMode
                    ? 'text-zinc-400 hover:text-zinc-200'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                <span className="relative">
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                  {id === 'watchlist' && savedCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-full bg-[#ff4f5e] text-white text-[10px] font-bold flex items-center justify-center">
                      {savedCount > 99 ? '99+' : savedCount}
                    </span>
                  )}
                </span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Desktop Side Rail */}
      <aside
        aria-label="Sidebar navigation"
        className={`hidden md:flex fixed left-0 top-0 bottom-0 w-56 z-30 flex-col border-r p-4 ${surface}`}
      >
        <div className="flex items-center gap-2.5 px-2 pb-6">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#ff4f5e] to-[#ff7b54] flex items-center justify-center shadow-lg shadow-[#ff4f5e]/20">
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="currentColor">
              <path d="M8 5.14v14l11-7-11-7z" />
            </svg>
          </div>
          <div className="leading-tight">
            <div className="font-bold text-sm tracking-tight">YouTune AI</div>
            <div className={`text-[11px] ${darkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>Personal Discovery</div>
          </div>
        </div>

        <nav className="flex flex-col gap-1 flex-1">
          {ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#ff4f5e]/14 text-[#ff4f5e]'
                    : darkMode
                    ? 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4.5 h-4.5" strokeWidth={active ? 2.4 : 1.9} />
                  {label}
                </span>
                {id === 'watchlist' && savedCount > 0 && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#ff4f5e]/20 text-[#ff4f5e]">
                    {savedCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className={`mt-auto rounded-xl p-3 text-xs border ${darkMode ? 'bg-white/[0.03] border-white/8 text-zinc-400' : 'bg-zinc-50 border-zinc-200 text-zinc-600'}`}>
          <div className="font-semibold text-emerald-400 mb-0.5">Official API Only</div>
          <p className="leading-relaxed">Uses YouTube Data API v3. Zero scraping or fake history.</p>
        </div>
      </aside>
    </>
  );
}
