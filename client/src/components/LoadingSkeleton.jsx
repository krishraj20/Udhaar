import React from 'react';

function SkeletonBlock({ className = '' }) {
  return <div className={`animate-pulse rounded bg-surface ${className}`} />;
}

function CardSkeleton() {
  return (
    <div className="bg-white border border-border rounded-card p-6 space-y-3">
      <SkeletonBlock className="h-4 w-1/3" />
      <SkeletonBlock className="h-5 w-2/3" />
      <SkeletonBlock className="h-4 w-1/2" />
    </div>
  );
}

function StatSkeleton() {
  return (
    <div className="bg-white border border-border rounded-card p-5 flex items-start justify-between">
      <div className="space-y-2 flex-1">
        <SkeletonBlock className="h-3 w-20" />
        <SkeletonBlock className="h-7 w-24" />
        <SkeletonBlock className="h-3 w-16" />
      </div>
      <SkeletonBlock className="h-10 w-10 rounded-full flex-shrink-0" />
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="bg-white border border-border rounded-card overflow-hidden">
      <div className="bg-surface px-4 py-3 flex gap-6">
        <SkeletonBlock className="h-3 w-24" />
        <SkeletonBlock className="h-3 w-32" />
        <SkeletonBlock className="h-3 w-20" />
        <SkeletonBlock className="h-3 w-16" />
      </div>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="px-4 py-3 flex gap-6 border-t border-border">
          <SkeletonBlock className="h-4 w-24" />
          <SkeletonBlock className="h-4 w-32" />
          <SkeletonBlock className="h-4 w-20" />
          <SkeletonBlock className="h-4 w-16" />
        </div>
      ))}
    </div>
  );
}

function BannerSkeleton() {
  return (
    <div className="bg-white border border-border rounded-card p-6 space-y-4">
      <SkeletonBlock className="h-6 w-1/3" />
      <SkeletonBlock className="h-4 w-2/3" />
      <div className="flex gap-3">
        <SkeletonBlock className="h-9 w-28 rounded-btn" />
        <SkeletonBlock className="h-9 w-28 rounded-btn" />
      </div>
    </div>
  );
}

const variantMap = {
  card: CardSkeleton,
  stat: StatSkeleton,
  table: TableSkeleton,
  banner: BannerSkeleton,
};

export default function LoadingSkeleton({ variant = 'card', count = 1 }) {
  const Component = variantMap[variant] || CardSkeleton;

  if (variant === 'stat') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: count }).map((_, i) => (
          <Component key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <Component key={i} />
      ))}
    </div>
  );
}
