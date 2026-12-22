'use client'

import { Eye, EyeOff, Lock } from 'lucide-react'
import { useState } from 'react'

const inputClass =
  'h-12 w-full rounded-2xl border border-[#DCD6E3] pr-12 pl-10 text-sm text-[#1E1A24] focus:border-[#4B4163] focus:outline-none'

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'className'> & { id: string; label: React.ReactNode }

// Password input with a lock icon and a button to show what was typed.
export function PasswordField({ id, label, ...props }: Props) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-bold text-[#1E1A24]">
        {label}
      </label>
      <div className="relative mt-1.5">
        <Lock aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B6573]" />
        <input id={id} type={visible ? 'text' : 'password'} className={inputClass} {...props} />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          aria-pressed={visible}
          aria-controls={id}
          className="absolute top-1/2 right-1 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#6B6573] hover:text-[#4B4163]"
        >
          <Icon aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
