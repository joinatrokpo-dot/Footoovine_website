import Link from 'next/link'
import type { CSSProperties } from 'react'

const linkStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  padding: '8px 12px',
  borderRadius: '6px',
  fontSize: '13px',
  fontWeight: 600,
  textDecoration: 'none',
  color: 'var(--theme-elevation-900)',
  backgroundColor: 'var(--theme-elevation-100)',
  border: '1px solid var(--theme-elevation-200)',
}

// Shown at the top of Payload's /cms sidebar so the main admin can jump straight back to the site.
export function BackToAppLinks() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '16px', width: '100%' }}>
      <Link href="/admin" style={linkStyle}>
        <span aria-hidden="true">←</span>
        <span>Retour à l’admin</span>
      </Link>
      <Link
        href="/"
        style={{
          ...linkStyle,
          fontWeight: 500,
          backgroundColor: 'transparent',
          color: 'var(--theme-elevation-700)',
        }}
      >
        <span>Voir le site</span>
      </Link>
    </div>
  )
}
