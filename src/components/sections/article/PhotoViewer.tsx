'use client'

import { X, ZoomIn, ZoomOut } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'

// Full-screen photos: the whole photo (no crop), swipe or arrows between photos, double tap / double click or the
// zoom button to zoom 2.5×, then move around by dragging. Pinch zoom is the browser's own.
export function PhotoViewer({
  images,
  title,
  startIndex,
  onClose,
}: {
  images: string[]
  title: string
  startIndex: number
  onClose: (index: number) => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(startIndex)
  const [zoomed, setZoomed] = useState<number | null>(null)

  useEffect(() => {
    dialogRef.current?.showModal()
    const track = trackRef.current
    if (track) track.scrollLeft = startIndex * track.clientWidth
  }, [startIndex])

  // Zooms photo i around the point (x, y), given as fractions of its box; a second call zooms out.
  const toggleZoom = (i: number, box: HTMLElement, x = 0.5, y = 0.5) => {
    const zoomIn = zoomed !== i
    setZoomed(zoomIn ? i : null)
    if (zoomIn)
      requestAnimationFrame(() =>
        box.scrollTo(x * box.scrollWidth - box.clientWidth / 2, y * box.scrollHeight - box.clientHeight / 2),
      )
  }

  const go = (step: number) => {
    const track = trackRef.current
    if (!track || zoomed !== null) return
    track.scrollTo({ left: (index + step) * track.clientWidth, behavior: 'smooth' })
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={`Photos de ${title}`}
      onClose={() => onClose(index)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1)
        if (e.key === 'ArrowLeft') go(-1)
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-black p-0 backdrop:bg-black"
    >
      <div
        ref={trackRef}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className={`flex h-full w-full snap-x snap-mandatory ${zoomed !== null ? 'overflow-hidden' : 'overflow-x-auto'}`}
      >
        {images.map((src, i) => (
          <div
            key={`${src}-${i}`}
            data-photo={i}
            onDoubleClick={(e) => {
              const { left, top, width, height } = e.currentTarget.getBoundingClientRect()
              toggleZoom(i, e.currentTarget, (e.clientX - left) / width, (e.clientY - top) / height)
            }}
            // touch-manipulation: a double tap reaches our zoom instead of zooming the whole page (pinch still works).
            className={`h-full w-full shrink-0 snap-center touch-manipulation ${zoomed === i ? 'overflow-auto cursor-zoom-out' : 'overflow-hidden cursor-zoom-in'}`}
          >
            <div className={`relative ${zoomed === i ? 'h-[250%] w-[250%]' : 'h-full w-full'}`}>
              <Image
                src={src}
                alt={`${title}, photo ${i + 1} sur ${images.length}`}
                fill
                sizes={zoomed === i ? '250vw' : '100vw'}
                className="object-contain"
              />
            </div>
          </div>
        ))}
      </div>

      <div className="absolute top-4 right-4 flex gap-2">
        <button
          type="button"
          onClick={() => {
            const box = trackRef.current?.querySelector<HTMLElement>(`[data-photo="${index}"]`)
            if (box) toggleZoom(index, box)
          }}
          aria-label={zoomed === index ? 'Dézoomer' : 'Zoomer'}
          aria-pressed={zoomed === index}
          className="press flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#1E1A24]"
        >
          {zoomed === index ? <ZoomOut className="h-5 w-5" /> : <ZoomIn className="h-5 w-5" />}
        </button>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Fermer"
          className="press flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#1E1A24]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      {images.length > 1 && (
        <p
          aria-live="polite"
          className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white tabular-nums"
        >
          {index + 1} / {images.length}
        </p>
      )}
    </dialog>
  )
}
