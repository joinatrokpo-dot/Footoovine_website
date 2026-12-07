import type { ReactNode } from 'react'

import { FrontendChrome } from '@/components/layout/FrontendChrome'

export default function FrontendLayout({ children }: { children: ReactNode }) {
  return <FrontendChrome>{children}</FrontendChrome>
}
