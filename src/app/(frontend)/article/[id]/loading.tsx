import { SkeletonBox } from '@/components/ui/Skeleton'

export default function ArticleLoading() {
  return (
    <div
      role="status"
      aria-label="Chargement de l’article"
      className="relative mx-auto max-w-lg bg-[#F4F1F6] md:my-6 md:overflow-hidden md:rounded-[32px] md:shadow-[0_12px_32px_-16px_rgba(30,26,36,0.14)]"
    >
      <span className="sr-only">Chargement de l’article…</span>
      <SkeletonBox className="h-[500px] w-full bg-[#DCD6E3]/50" />

      <div className="relative -mt-2 flex min-h-[352px] flex-col rounded-t-[32px] bg-white px-6 pt-[22px] pb-[30px]">
        <div className="flex items-baseline justify-between gap-3">
          <SkeletonBox className="h-7 w-2/3 rounded-2xl" />
          <SkeletonBox className="h-6 w-24 rounded-full" />
        </div>
        <div className="mt-3.5 flex gap-2">
          <SkeletonBox className="h-8 w-20 rounded-full bg-[#EEEAF4]" />
          <SkeletonBox className="h-8 w-28 rounded-full bg-[#EEEAF4]" />
          <SkeletonBox className="h-8 w-24 rounded-full bg-[#EEEAF4]" />
        </div>
        <div className="mt-4 space-y-2">
          <SkeletonBox className="h-4 w-full rounded-full" />
          <SkeletonBox className="h-4 w-5/6 rounded-full" />
        </div>
        <div className="mt-auto flex gap-2.5 pt-6">
          <SkeletonBox className="h-14 flex-1 rounded-full bg-[#4B4163]/20" />
          <SkeletonBox className="h-14 w-14 rounded-full bg-[#BDB3D6]/50" />
        </div>
      </div>
    </div>
  )
}
