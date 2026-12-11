import { SkeletonBox } from '@/components/ui/Skeleton'

export default function CompteLoading() {
  return (
    <div
      role="status"
      aria-label="Chargement de ton espace"
      className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <span className="sr-only">Chargement de ton espace…</span>
      <div className="space-y-2">
        <SkeletonBox className="h-3 w-28 rounded-full" />
        <SkeletonBox className="h-8 w-56 rounded-2xl" />
      </div>

      <div className="rounded-[24px] bg-white p-6 space-y-3">
        <SkeletonBox className="h-5 w-48 rounded-full" />
        <SkeletonBox className="h-4 w-full max-w-md rounded-full" />
        <div className="grid gap-4 pt-2 md:grid-cols-2">
          <SkeletonBox className="h-36 rounded-[22px] bg-[#F4F1F6]" />
          <SkeletonBox className="h-36 rounded-[22px] bg-[#F4F1F6]" />
        </div>
      </div>
    </div>
  )
}
