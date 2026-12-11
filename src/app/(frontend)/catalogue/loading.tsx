import { ArticleGridSkeleton, SkeletonBox } from '@/components/ui/Skeleton'

export default function CatalogueLoading() {
  return (
    <section
      role="status"
      aria-label="Chargement du catalogue"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <span className="sr-only">Chargement du catalogue…</span>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <SkeletonBox className="h-3 w-20 rounded-full" />
          <SkeletonBox className="h-8 w-56 rounded-2xl" />
          <SkeletonBox className="h-4 w-48 rounded-full" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SkeletonBox className="h-12 w-64 rounded-full bg-white" />
          <SkeletonBox className="h-12 w-28 rounded-full bg-white" />
          <SkeletonBox className="h-12 w-40 rounded-full bg-white" />
        </div>
      </div>

      <div className="mt-4 flex gap-2 overflow-hidden">
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonBox key={i} className="h-11 w-24 shrink-0 rounded-[14px] bg-white" />
        ))}
      </div>

      <div className="mt-4">
        <ArticleGridSkeleton count={8} />
      </div>
    </section>
  )
}
