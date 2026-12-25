import { AlertTriangle, CheckCircle2, KeyRound, RefreshCw, ShieldCheck } from 'lucide-react';

interface ApiSetupScreenProps {
  darkMode: boolean;
  onRecheck: () => void;
  checking: boolean;
  serverReachable: boolean;
  errorMessage?: string | null;
}

export function ApiSetupScreen({
  darkMode,
  onRecheck,
  checking,
  serverReachable,
  errorMessage,
}: ApiSetupScreenProps) {
  const card = darkMode ? 'bg-[#12161f] border-white/10' : 'bg-white border-zinc-200';
  const sub = darkMode ? 'bg-white/[0.04] border-white/8' : 'bg-zinc-50 border-zinc-200';
  const muted = darkMode ? 'text-zinc-400' : 'text-zinc-600';

  return (
    <div className={`rounded-2xl border p-5 sm:p-7 space-y-5 max-w-2xl mx-auto animate-fade-up ${card}`}>
      <div className="flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
          {serverReachable ? <KeyRound className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold tracking-tight">
            {serverReachable
              ? 'YouTube Data API v3 Key Required'
              : 'Backend API Server Not Reachable'}
          </h2>
          <p className={`text-sm leading-relaxed ${muted}`}>
            {serverReachable
              ? 'YouTune AI never displays fake recommendations or scrapes YouTube. Connect your official server-side YouTube Data API v3 key to load real, personalized videos.'
              : 'Make sure the Node.js backend server is running on port 4000 so requests stay secure and API keys never touch the browser.'}
          </p>
          {errorMessage && (
            <p className="text-xs text-rose-400 pt-1">{errorMessage}</p>
          )}
        </div>
      </div>

      <div className={`rounded-xl border p-4 space-y-3 text-xs ${sub}`}>
        <div className="font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5 text-amber-400">
          <ShieldCheck className="w-4 h-4" /> Quick Setup (Takes 2 Minutes)
        </div>
        <ol className={`space-y-2.5 list-decimal list-inside leading-relaxed ${muted}`}>
          <li>
            Go to <strong className={darkMode ? 'text-zinc-100' : 'text-zinc-900'}>Google Cloud Console</strong> → create a project → enable{' '}
            <strong className={darkMode ? 'text-zinc-100' : 'text-zinc-900'}>YouTube Data API v3</strong>.
          </li>
          <li>
            Open <strong className={darkMode ? 'text-zinc-100' : 'text-zinc-900'}>Credentials → Create API key</strong> (keep it restricted to YouTube Data API v3).
          </li>
          <li>
            Copy <code className="px-1.5 py-0.5 rounded bg-black/30 font-mono">server/.env.example</code> to{' '}
            <code className="px-1.5 py-0.5 rounded bg-black/30 font-mono">server/.env</code> and set:
            <pre className="mt-2 p-2.5 rounded-lg bg-black/40 text-zinc-200 font-mono text-[11px] overflow-x-auto">
              YOUTUBE_API_KEY=your_real_api_key_here
            </pre>
          </li>
          <li>
            Start (or restart) the backend with{' '}
            <code className="px-1.5 py-0.5 rounded bg-black/30 font-mono">npm run dev</code> from the project root, then click{' '}
            <strong>Recheck Connection</strong> below.
          </li>
        </ol>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-emerald-400">
          <CheckCircle2 className="w-4 h-4" />
          <span>You can already configure your Interests, Playlists &amp; Profile offline!</span>
        </div>
        <button
          type="button"
          onClick={onRecheck}
          disabled={checking}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#ff4f5e] hover:bg-[#ff6673] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
          {checking ? 'Checking…' : 'Recheck Connection'}
        </button>
      </div>
    </div>
  );
}
