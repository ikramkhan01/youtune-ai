import { Mail, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSignedIn: (email: string) => void;
}

export function AuthModal({ open, onClose, onSignedIn }: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setStatus(null);
    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setStatus('Check your email to confirm your account, then sign in.');
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (data.user?.email) onSignedIn(data.user.email);
        onClose();
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async () => {
    if (!supabase) return;
    setLoading(true);
    setStatus(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) setStatus(error.message);
    setLoading(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/10 bg-[#12161f] text-zinc-100 p-6 space-y-4 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in"
          className="absolute top-3.5 right-3.5 p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div>
          <h2 className="text-lg font-bold">{mode === 'signin' ? 'Sign in to YouTune AI' : 'Create your account'}</h2>
          <p className="text-xs text-zinc-400 mt-0.5">Sync your interests, playlists, and feedback securely via Supabase.</p>
        </div>

        {!isSupabaseConfigured ? (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs space-y-2">
            <div className="font-semibold text-amber-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> Local-Only Mode Active
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Supabase environment variables aren't configured yet, so your profile, interests, and watchlist are saved safely in this browser. Add <code className="font-mono bg-black/30 px-1 rounded">VITE_SUPABASE_URL</code> and <code className="font-mono bg-black/30 px-1 rounded">VITE_SUPABASE_ANON_KEY</code> in <code className="font-mono bg-black/30 px-1 rounded">web/.env</code> to enable email &amp; Google sign-in.
            </p>
          </div>
        ) : (
          <>
            <form onSubmit={submit} className="space-y-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-[#ff4f5e]"
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min. 6 characters)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-[#ff4f5e]"
              />
              {status && <p className="text-xs text-amber-400">{status}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-[#ff4f5e] hover:bg-[#ff6673] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Mail className="w-4 h-4" />
                {mode === 'signin' ? 'Sign in with Email' : 'Create Account'}
              </button>
            </form>

            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={loading}
              className="w-full py-2.5 rounded-xl border border-white/15 hover:bg-white/5 text-sm font-medium cursor-pointer"
            >
              Continue with Google
            </button>

            <div className="text-center text-xs text-zinc-400">
              {mode === 'signin' ? 'New here?' : 'Already have an account?'}{' '}
              <button
                type="button"
                onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
                className="text-[#ff4f5e] font-semibold hover:underline cursor-pointer"
              >
                {mode === 'signin' ? 'Create account' : 'Sign in'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
