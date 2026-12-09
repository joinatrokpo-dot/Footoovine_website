// Shown at once on every tap while the next page loads on the server: a soft skeleton of the phone layout.
export default function Loading() {
  return (
    <div role="status" aria-label="Chargement" className="px-5 pt-14">
      <div className="h-4 w-20 animate-pulse rounded-full bg-[#E4DFEC] motion-reduce:animate-none" />
      <div className="mt-3 h-8 w-44 animate-pulse rounded-full bg-[#E4DFEC] motion-reduce:animate-none" />
      <div className="mt-6 h-[156px] animate-pulse rounded-[28px] bg-[#E4DFEC] motion-reduce:animate-none" />
      <div className="mt-6 grid grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[210px] animate-pulse rounded-[22px] bg-white motion-reduce:animate-none" />
        ))}
      </div>
    </div>
  )
}
