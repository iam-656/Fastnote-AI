export default function Loading() {
  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Header Skeleton */}
      <header className="border-b border-zinc-800 bg-zinc-950/50 p-4">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-zinc-900 animate-pulse" />
            <div className="space-y-2">
              <div className="h-6 w-48 rounded bg-zinc-900 animate-pulse" />
              <div className="h-3 w-32 rounded bg-zinc-900 animate-pulse" />
            </div>
          </div>
          <div className="flex gap-3">
            <div className="h-10 w-24 rounded-lg bg-zinc-900 animate-pulse" />
            <div className="h-10 w-24 rounded-lg bg-zinc-900 animate-pulse" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-8">
          {/* Video Skeleton */}
          <div className="aspect-video w-full rounded-2xl bg-zinc-900 animate-pulse border border-zinc-800" />
          
          {/* Transcript Skeleton */}
          <div className="space-y-6">
            <div className="h-6 w-32 rounded bg-zinc-900 animate-pulse mb-6" />
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex gap-4">
                <div className="h-8 w-8 rounded-full bg-zinc-900 animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-24 rounded bg-zinc-900 animate-pulse" />
                  <div className="h-3 w-full rounded bg-zinc-900 animate-pulse" />
                  <div className="h-3 w-3/4 rounded bg-zinc-900 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-1 space-y-8">
          <div className="h-6 w-32 rounded bg-zinc-900 animate-pulse mb-6" />
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-3">
                <div className="h-4 w-24 rounded bg-zinc-900 animate-pulse" />
                <div className="h-20 w-full rounded bg-zinc-900 animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
