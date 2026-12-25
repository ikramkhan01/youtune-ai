import { Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallPromptBanner() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const installedHandler = () => {
      setDeferred(null);
    };
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', installedHandler);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, []);

  if (!deferred || dismissed) return null;

  const handleInstall = async () => {
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === 'accepted') setDeferred(null);
  };

  return (
    <div className="fixed bottom-18 md:bottom-5 right-3 left-3 md:left-auto md:w-80 z-40 rounded-2xl border border-[#ff4f5e]/40 bg-[#12161f]/95 backdrop-blur-lg p-3.5 shadow-2xl flex items-center gap-3 text-zinc-100">
      <img src="/icons/icon-192.png" alt="YouTune AI" className="w-10 h-10 rounded-xl shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="text-xs font-bold leading-tight">Install YouTune AI</div>
        <div className="text-[11px] text-zinc-400 truncate">Add to your Android home screen</div>
      </div>
      <button
        type="button"
        onClick={handleInstall}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#ff4f5e] hover:bg-[#ff6673] text-white text-[11px] font-semibold shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" /> Install
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss install banner"
        className="p-1 text-zinc-400 hover:text-white cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
