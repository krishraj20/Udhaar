/**
 * Tactile Loading Skeleton in off-white and sage-soft.
 * Replaces plain text loading messages with smooth pulse animations.
 */
export default function LoadingSkeleton({ variant = 'card', count = 1 }) {
  const items = Array.from({ length: count });

  if (variant === 'stat') {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-pulse">
        {items.map((_, i) => (
          <div
            key={i}
            className="p-4 bg-white/70 border-2 border-ink/20 rounded-xl flex flex-col gap-2"
          >
            <div className="w-16 h-3 bg-sage-soft/60 rounded" />
            <div className="w-24 h-6 bg-sage-soft rounded" />
            <div className="w-20 h-2 bg-sage-soft/40 rounded mt-1" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div className="w-full bg-white/80 border-2 border-ink/20 rounded-xl overflow-hidden animate-pulse">
        <div className="p-4 border-b border-ink/10 flex items-center justify-between">
          <div className="w-32 h-4 bg-sage-soft rounded" />
          <div className="w-20 h-4 bg-sage-soft/60 rounded" />
        </div>
        <div className="divide-y divide-ink/10">
          {items.map((_, i) => (
            <div key={i} className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-sage-soft/60 shrink-0" />
                <div className="flex flex-col gap-1.5">
                  <div className="w-28 h-3.5 bg-sage-soft rounded" />
                  <div className="w-20 h-2.5 bg-sage-soft/40 rounded" />
                </div>
              </div>
              <div className="w-16 h-4 bg-sage-soft rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'banner') {
    return (
      <div className="p-4 bg-white/70 border-2 border-ink/20 rounded-xl flex items-center gap-3 animate-pulse">
        <div className="w-6 h-6 rounded-full bg-sage-soft shrink-0" />
        <div className="flex-1 flex flex-col gap-1.5">
          <div className="w-48 h-3.5 bg-sage-soft rounded" />
          <div className="w-32 h-2.5 bg-sage-soft/40 rounded" />
        </div>
      </div>
    );
  }

  // Default: card skeleton
  return (
    <div className="space-y-4 animate-pulse">
      {items.map((_, i) => (
        <div
          key={i}
          className="p-6 bg-white/80 border-2 border-ink/20 rounded-2xl flex flex-col gap-3 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <div className="w-36 h-5 bg-sage-soft rounded" />
            <div className="w-16 h-4 bg-sage-soft/60 rounded-full" />
          </div>
          <div className="w-full h-2 bg-sage-soft/40 rounded mt-2" />
          <div className="flex justify-between items-center pt-2">
            <div className="w-24 h-3 bg-sage-soft/60 rounded" />
            <div className="w-20 h-4 bg-sage-soft rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

