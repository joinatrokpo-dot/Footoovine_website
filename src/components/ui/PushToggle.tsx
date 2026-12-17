'use client'

import { useEffect, useState } from 'react'

import { useFootoovine } from '@/context/FootoovineContext'
import { disablePush, enablePush, getPushStatus, type PushStatus } from '@/lib/pushClient'

const HELP: Record<PushStatus, string> = {
  on: 'Activées sur cet appareil : commandes, colis, articles.',
  off: 'Commandes, colis, articles : reçois les nouvelles même quand le site est fermé.',
  denied: 'Les notifications sont bloquées. Autorise-les pour Footoovine dans les réglages de ton navigateur.',
  'ios-install':
    'Sur iPhone : touche « Partager », puis « Sur l’écran d’accueil ». Ouvre Footoovine depuis cette icône pour activer les notifications.',
  unsupported: 'Ce navigateur ne permet pas les notifications.',
}

// onlyWhenOff: short invitation in the bell, gone once the device is on.
export function PushToggle({ onlyWhenOff = false }: { onlyWhenOff?: boolean }) {
  const { user, vapidPublicKey, showToast } = useFootoovine()
  const [status, setStatus] = useState<PushStatus | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getPushStatus()
      .catch(() => 'unsupported' as const)
      .then((s) => active && setStatus(s))
    return () => {
      active = false
    }
  }, [])

  if (!user || !vapidPublicKey || !status || (onlyWhenOff && status !== 'off')) return null

  const handleClick = async () => {
    setBusy(true)
    setError('')
    try {
      if (status === 'on') {
        await disablePush()
        setStatus('off')
        showToast('Notifications désactivées sur cet appareil.')
      } else {
        const next = await enablePush(vapidPublicKey, user.id)
        setStatus(next)
        if (next === 'on') showToast('Notifications activées sur cet appareil.')
      }
    } catch (err) {
      console.error('Notifications push', err)
      setError('Ça n’a pas marché. Vérifie ta connexion et réessaie.')
      setStatus(await getPushStatus().catch(() => 'off' as const))
    } finally {
      setBusy(false)
    }
  }

  const canToggle = status === 'on' || status === 'off'

  return (
    <div className={onlyWhenOff ? 'border-b border-[#DCD6E3] bg-[#F4F1F6] px-5 py-3' : 'mt-3 rounded-[22px] bg-white p-4'}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          {!onlyWhenOff && <p className="text-[15px]">Notifications</p>}
          <p className="text-[13px] leading-[18px] text-[#6B6573]">{HELP[status]}</p>
        </div>
        {canToggle && (
          <button
            type="button"
            onClick={handleClick}
            disabled={busy}
            aria-label={status === 'on' ? 'Désactiver les notifications' : 'Activer les notifications'}
            className={`press min-h-11 shrink-0 cursor-pointer rounded-full px-4 text-[13px] font-semibold disabled:opacity-50 ${
              status === 'on' ? 'border border-[#4B4163] bg-white text-[#4B4163]' : 'bg-[#4B4163] text-white'
            }`}
          >
            {busy ? 'Un instant…' : status === 'on' ? 'Désactiver' : 'Activer'}
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[13px] font-semibold text-[#B91C1C]">
          {error}
        </p>
      )}
    </div>
  )
}
