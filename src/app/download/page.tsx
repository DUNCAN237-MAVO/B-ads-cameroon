import Link from "next/link";
import InstallAppButton from "@/components/InstallAppButton";

export default function DownloadPage() {
  return (
    <div className="page-shell grid min-h-[70vh] place-items-center py-12">
      <section className="glass-card w-full max-w-3xl rounded-3xl p-6 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#c5a3ff]">B-ADS progressive web app</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">Take B-ADS with you.</h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-[#a4a198]">B-ADS installs from the live HTTPS website. It opens in its own app window and keeps the main pages available for a more app-like experience.</p>
        <div className="mt-7 grid gap-4 md:grid-cols-2">
          <article className="rounded-2xl border border-white/10 bg-black/15 p-5"><h2 className="font-semibold">Android</h2><ol className="mt-3 space-y-2 text-sm leading-6 text-[#a4a198]"><li>1. Open the Vercel B-ADS website in Chrome.</li><li>2. Tap Install app or open the ⋮ menu.</li><li>3. Choose Install app / Add to Home screen and confirm.</li></ol></article>
          <article className="rounded-2xl border border-white/10 bg-black/15 p-5"><h2 className="font-semibold">iPhone or iPad</h2><ol className="mt-3 space-y-2 text-sm leading-6 text-[#a4a198]"><li>1. Open the website in Safari.</li><li>2. Tap Share at the bottom of the screen.</li><li>3. Choose Add to Home Screen and tap Add.</li></ol></article>
        </div>
        <div className="mt-7 flex flex-wrap gap-3"><InstallAppButton className="gold-button" /><Link href="/" className="outline-button">Back home</Link></div>
        <p className="mt-5 text-xs leading-5 text-[#8e8a80]">For security, browsers only install a PWA from a secure HTTPS origin or localhost. B-ADS does not currently ship a Play Store APK.</p>
      </section>
    </div>
  );
}
