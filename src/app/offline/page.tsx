import Link from "next/link";

export default function OfflinePage() {
  return (
    <div className="page-shell grid min-h-[65vh] place-items-center py-16">
      <section className="glass-card max-w-lg rounded-3xl p-8 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-[#f0d48a]/50 bg-[#d8ad4c] text-2xl font-black text-[#17130a]">B</div>
        <h1 className="mt-5 text-2xl font-semibold">You’re offline</h1>
        <p className="mt-3 text-sm leading-6 text-[#a4a198]">Reconnect to load live ads, save a project or contact MTN MoMo. Previously opened B-ADS pages may be available from your browser cache.</p>
        <Link href="/" className="gold-button mt-6">Try again</Link>
      </section>
    </div>
  );
}
