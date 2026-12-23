export default function FeedLoading() {
  return (
    <main className="page-shell py-10 sm:py-14" aria-busy="true">
      <div className="mx-auto max-w-[680px]">
        <span className="sr-only">Loading the Cameroon feed</span>
        <div className="mb-7 space-y-3">
          <div className="h-3 w-40 animate-pulse rounded bg-white/10" />
          <div className="h-10 w-64 max-w-full animate-pulse rounded bg-white/10" />
          <div className="h-4 w-80 max-w-full animate-pulse rounded bg-white/[0.06]" />
        </div>
        <div className="mb-5 h-14 animate-pulse rounded-2xl bg-white/[0.06]" />
        <div className="glass-card h-[420px] animate-pulse rounded-2xl bg-white/[0.04]" />
      </div>
    </main>
  );
}
