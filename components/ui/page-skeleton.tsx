export function PageSkeleton() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50/70 via-slate-50 to-slate-100">
      <div className="h-14 border-b border-slate-200 bg-white" />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6 animate-pulse">
        <div className="space-y-2">
          <div className="h-7 w-56 rounded-lg bg-slate-200" />
          <div className="h-4 w-80 rounded-lg bg-slate-200" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="h-24 rounded-xl bg-white border border-slate-200" />
          <div className="h-24 rounded-xl bg-white border border-slate-200" />
          <div className="h-24 rounded-xl bg-white border border-slate-200" />
        </div>
        <div className="h-56 rounded-xl bg-white border border-slate-200" />
      </main>
    </div>
  );
}
