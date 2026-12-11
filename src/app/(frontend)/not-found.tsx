import Link from 'next/link'

export default function FrontendNotFound() {
  return (
    <section className="mx-auto max-w-lg px-4 py-12 sm:py-16">
      <div className="relative overflow-hidden rounded-[32px] border border-[#DCD6E3] bg-white p-7 text-center shadow-[0_12px_32px_-16px_rgba(30,26,36,0.14)] sm:p-10 animate-ftv-enter">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-14 -right-14 h-44 w-44 rounded-full bg-[#EEEAF4]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-[#F7E6EC]"
        />

        <div className="relative z-10">
          <span className="inline-flex rounded-full bg-[#EEEAF4] px-3.5 py-1 text-xs font-bold tracking-wider text-[#4B4163] uppercase">
            Page 404
          </span>
          <h1 className="mt-4 ftv-titre-1 text-[#1E1A24]">Introuvable</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#6B6573]">
            Cet article a peut-être trouvé une seconde vie ailleurs…
          </p>

          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href="/catalogue"
              className="press inline-flex h-12 items-center justify-center rounded-full bg-[#4B4163] px-6 text-sm font-bold text-white"
            >
              Voir le catalogue
            </Link>
            <Link
              href="/"
              className="press inline-flex h-12 items-center justify-center rounded-full border border-[#4B4163] bg-white px-6 text-sm font-bold text-[#4B4163]"
            >
              Retour à l’accueil
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
