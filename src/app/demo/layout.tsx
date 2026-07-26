/**
 * Demo layout — the designer's shell around every sandbox screen.
 *
 * The active nav item is derived from the URL rather than held in state, so a
 * shared link opens on the right screen with the right section highlighted.
 */
import type { ReactNode } from 'react'
import { headers } from 'next/headers'
import Shell, { ROUTES, type Screen } from '@/components/Shell'

export const dynamic = 'force-dynamic'

const screenFor = (pathname: string): Screen => {
  const entry = Object.entries(ROUTES).find(([, route]) => route === pathname)
  return (entry?.[0] as Screen) ?? 'admin-dashboard'
}

export default async function DemoLayout({ children }: { children: ReactNode }) {
  const pathname = (await headers()).get('x-pathname') ?? ''
  return <Shell active={screenFor(pathname)}>{children}</Shell>
}
