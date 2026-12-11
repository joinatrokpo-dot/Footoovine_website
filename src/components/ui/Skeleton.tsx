export function SkeletonBox({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`motion-safe:animate-pulse bg-[#DCD6E3]/65 ${className}`} />
}

export function ArticleGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="rounded-[22px] bg-white px-1.5 pt-1.5 pb-3">
          <SkeletonBox className="h-[150px] w-full rounded-[18px] bg-[#EEEAF4]" />
          <div className="mx-1.5 mt-2.5 space-y-2">
            <SkeletonBox className="h-4 w-3/4 rounded-full" />
            <SkeletonBox className="h-4 w-1/2 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  )
}
