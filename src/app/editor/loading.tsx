export default function EditorLoading() {
  return (
    <main className="page-shell py-8 sm:py-12" aria-busy="true">
      <span className="sr-only">Loading the video editor</span>
      <div className="mb-6 space-y-3">
        <div className="h-3 w-32 animate-pulse rounded bg-white/10" />
        <div className="h-9 w-72 max-w-full animate-pulse rounded bg-white/10" />
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
        <div className="glass-card min-h-[420px] animate-pulse rounded-3xl bg-white/[0.04]" />
        <div className="glass-card min-h-[420px] animate-pulse rounded-3xl bg-white/[0.04]" />
      </div>
    </main>
  );
}
