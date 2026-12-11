import { SkeletonBox } from '@/components/ui/Skeleton'

export default function AdminLoading() {
  return (
    <div
      role="status"
      aria-label="Chargement de l’espace administration"
      className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
    >
      <span className="sr-only">Chargement de l’espace administration…</span>
      <div className="overflow-hidden rounded-[32px] border border-[#DCD6E3] bg-white lg:flex">
        <div className="bg-[#1E1A24] p-6 lg:w-64 lg:shrink-0">
          <SkeletonBox className="h-6 w-40 rounded-full bg-white/15" />
          <div className="mt-6 space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <SkeletonBox key={i} className="h-11 w-full rounded-2xl bg-white/10" />
            ))}
          </div>
        </div>

        <div className="flex-1 space-y-6 bg-[#F4F1F6] p-6 sm:p-8">
          <SkeletonBox className="h-8 w-64 rounded-2xl" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonBox key={i} className="h-28 rounded-[24px] bg-white" />
            ))}
          </div>
          <SkeletonBox className="h-56 rounded-[24px] bg-white" />
        </div>
      </div>
    </div>
  )
}
