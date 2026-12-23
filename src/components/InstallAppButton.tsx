"use client";

import { useEffect, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export default function InstallAppButton({ className = "outline-button" }: { className?: string }) {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const handleInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
    };
    const handleInstalled = () => setInstallEvent(null);
    window.addEventListener("beforeinstallprompt", handleInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const install = async () => {
    if (!installEvent) {
      setShowHelp(true);
      return;
    }
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === "accepted") setInstallEvent(null);
  };

  return (
    <>
      <button type="button" className={className} onClick={install}>
        Download App
      </button>
      {showHelp && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-labelledby="install-help-title">
          <div className="glass-card w-full max-w-md rounded-3xl p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c5a3ff]">B-ADS app</p>
                <h2 id="install-help-title" className="mt-2 text-2xl font-semibold">Add B-ADS to your home screen</h2>
              </div>
              <button type="button" aria-label="Close install instructions" className="text-2xl text-[#bdbab1]" onClick={() => setShowHelp(false)}>×</button>
            </div>
            <ol className="mt-5 space-y-3 text-sm leading-6 text-[#c2c0b9]">
              <li><strong className="text-white">Android:</strong> open this page in Chrome, then choose Install app or Add to Home screen from the browser menu.</li>
              <li><strong className="text-white">iPhone:</strong> open this page in Safari, tap Share, then choose Add to Home Screen.</li>
            </ol>
            <p className="mt-4 text-xs text-[#8e8a80]">Install options appear when the browser supports them and this site is served over HTTPS.</p>
            <button type="button" className="gold-button mt-6 w-full" onClick={() => setShowHelp(false)}>Got it</button>
          </div>
        </div>
      )}
    </>
  );
}
