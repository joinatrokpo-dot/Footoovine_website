'use client'

import { useEffect, useRef } from 'react'

interface SignaturePadProps {
  // The typed full name, offered as a signature for people who cannot draw (keyboard, screen reader).
  name: string
  // Called with a PNG data URL after each stroke, or null once cleared.
  onChange: (png: string | null) => void
}

// Finger or mouse signature on a canvas (no library). touch-action: none keeps the page still while signing.
export function SignaturePad({ name, onChange }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const typedNameRef = useRef<string | null>(null)
  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  })

  // If the typed name changes after « Signer avec mon nom tapé », clear the signature so name and PDF match.
  useEffect(() => {
    if (typedNameRef.current !== null && typedNameRef.current !== name) {
      typedNameRef.current = null
      const canvas = canvasRef.current
      if (canvas) canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
      onChangeRef.current(null)
    }
  }, [name])

  // Sizes the drawing to the box; a rotation or resize starts the signature over (the old strokes would be stretched).
  useEffect(() => {
    const canvas = canvasRef.current!
    let width = 0
    const fit = () => {
      if (canvas.clientWidth === width) return
      const hadSize = width > 0
      width = canvas.clientWidth
      const ratio = window.devicePixelRatio || 1
      canvas.width = canvas.clientWidth * ratio
      canvas.height = canvas.clientHeight * ratio
      const ctx = canvas.getContext('2d')!
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.lineWidth = 2.2
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = '#1E1A24'
      ctx.fillStyle = '#1E1A24'
      if (hadSize) onChangeRef.current(null)
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    return [e.clientX - box.left, e.clientY - box.top] as const
  }

  const start = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drawing.current = true
    typedNameRef.current = null
    const ctx = e.currentTarget.getContext('2d')!
    const [x, y] = point(e)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 0.1, y + 0.1)
    ctx.stroke()
  }

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    const ctx = e.currentTarget.getContext('2d')!
    const [x, y] = point(e)
    ctx.lineTo(x, y)
    ctx.stroke()
  }

  const end = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    drawing.current = false
    onChange(e.currentTarget.toDataURL('image/png'))
  }

  const clear = () => {
    typedNameRef.current = null
    const canvas = canvasRef.current!
    canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height)
    onChange(null)
  }

  // Writes the typed name in the box, in a handwriting-like italic.
  const useName = () => {
    typedNameRef.current = name
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    let size = 40
    do {
      ctx.font = `italic ${size}px "Brush Script MT", "Segoe Script", cursive`
      size -= 2
    } while (size > 14 && ctx.measureText(name).width > w - 32)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(name, w / 2, h / 2)
    onChange(canvas.toDataURL('image/png'))
  }

  return (
    <div>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Cadre de signature : dessine ta signature au doigt ou à la souris"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        className="mt-1.5 block h-40 w-full cursor-crosshair touch-none rounded-[14px] border border-dashed border-[#9A91A6] bg-white"
      />
      <div className="mt-1 flex flex-wrap gap-x-5">
        <button type="button" onClick={clear} className="min-h-11 cursor-pointer text-[13px] text-[#4B4163] underline">
          Effacer la signature
        </button>
        <button
          type="button"
          onClick={useName}
          disabled={name.trim().length < 3}
          className="min-h-11 cursor-pointer text-[13px] text-[#4B4163] underline disabled:cursor-not-allowed disabled:opacity-50"
        >
          Signer avec mon nom tapé
        </button>
      </div>
    </div>
  )
}
