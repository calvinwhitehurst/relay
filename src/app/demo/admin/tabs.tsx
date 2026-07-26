'use client'

/**
 * ARIA tabs (ACC-F1-11, INT-F1-05).
 *
 * Selected tab persists in the URL query string so a shared link opens the same
 * panel. Panel content swaps with no transition — data views do not animate.
 */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import styles from './admin.module.css'

export interface Tab {
  id: string
  label: string
}

export const Tabs = ({
  tabs,
  active,
  children,
}: {
  tabs: readonly Tab[]
  active: string
  children: ReactNode
}) => {
  const router = useRouter()
  const list = useRef<HTMLDivElement>(null)

  // ArrowLeft/Right move with automatic activation; Home/End jump to the ends.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = tabs.findIndex((t) => t.id === active)
    let next = index
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = tabs.length - 1
    else return

    event.preventDefault()
    const target = tabs[next]!
    router.push(`?tab=${target.id}`, { scroll: false })
    list.current?.querySelector<HTMLElement>(`#tab-${target.id}`)?.focus()
  }

  return (
    <>
      <div role="tablist" aria-label="Report sections" className={styles.tablist} ref={list} onKeyDown={onKeyDown}>
        {tabs.map((tab) => {
          const selected = tab.id === active
          return (
            <Link
              key={tab.id}
              id={`tab-${tab.id}`}
              href={`?tab=${tab.id}`}
              scroll={false}
              role="tab"
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              className={styles.tab}
              data-selected={selected}
            >
              {tab.label}
            </Link>
          )
        })}
      </div>
      <div
        role="tabpanel"
        id={`panel-${active}`}
        aria-labelledby={`tab-${active}`}
        tabIndex={-1}
        className={styles.panel}
      >
        {children}
      </div>
    </>
  )
}
