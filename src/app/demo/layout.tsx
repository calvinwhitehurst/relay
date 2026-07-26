/**
 * Demo layout — the designer's shell and the four demo controls around every
 * sandbox screen.
 */
import type { ReactNode } from 'react'
import Shell from '@/components/Shell'
import { ControlBar } from './ControlBar'
import { readSession } from '@/lib/demo/store'

export const dynamic = 'force-dynamic'

export default async function DemoLayout({ children }: { children: ReactNode }) {
  const session = await readSession()

  return (
    <Shell>
      {/* Persistent, above every screen. Four controls are what make the
          sandbox playable rather than watchable. */}
      <ControlBar session={session} />
      {children}
    </Shell>
  )
}
