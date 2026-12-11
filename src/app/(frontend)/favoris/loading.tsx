import { ArticleGridSkeleton, SkeletonBox } from '@/components/ui/Skeleton'

export default function FavorisLoading() {
  return (
    <section
      role="status"
      aria-label="Chargement des coups de cœur"
      className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8"
    >
      <span className="sr-only">Chargement des coups de cœur…</span>
      <div className="flex items-center justify-between gap-3">
        <SkeletonBox className="h-8 w-52 rounded-2xl" />
        <SkeletonBox className="h-4 w-20 rounded-full" />
      </div>
      <div className="mt-4">
        <ArticleGridSkeleton count={4} />
      </div>
    </section>
  )
}
