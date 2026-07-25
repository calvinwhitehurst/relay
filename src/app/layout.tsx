import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import {
  Atkinson_Hyperlegible_Next,
  IBM_Plex_Mono,
  Noto_Sans_Arabic,
  Noto_Sans_Bengali,
  Noto_Sans_Gurmukhi,
} from 'next/font/google'
import '@/styles/tokens.css'
import '@/styles/base.css'

/**
 * Two weights only, 400 and 500. No bold, no light, no italic, no all-caps
 * anywhere in the product — from the designer's export, §4.
 *
 * Atkinson Hyperlegible Next is a legibility-first face designed with the
 * Braille Institute; it carries the interface and the patient body. Noto Sans
 * covers the non-Latin scripts in the demo set. Everything is self-hosted by
 * next/font rather than fetched from Google at runtime, because a patient on a
 * slow connection should not wait on a third party to read an appointment.
 */
const ui = Atkinson_Hyperlegible_Next({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-ui-loaded',
  display: 'swap',
})

/**
 * One family per script, not one "Noto Sans" for all of them.
 *
 * Noto Sans does not carry Bengali, Perso-Arabic or Gurmukhi glyphs — the
 * subsets are separate families. Loading the wrong one renders tofu, or worse,
 * silently falls back to a system face whose digits are Latin. Decision D7
 * requires an actual rendering check rather than an assumption that "Noto
 * covers it"; the TypeScript error this replaces was that check firing.
 */
const arabic = Noto_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500'],
  variable: '--font-arabic-loaded',
  display: 'swap',
})

const bengali = Noto_Sans_Bengali({
  subsets: ['bengali'],
  weight: ['400', '500'],
  variable: '--font-bengali-loaded',
  display: 'swap',
})

const gurmukhi = Noto_Sans_Gurmukhi({
  subsets: ['gurmukhi'],
  weight: ['400', '500'],
  variable: '--font-gurmukhi-loaded',
  display: 'swap',
})

const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-mono-loaded',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Relay',
  description: 'Patient communications platform — synthetic demonstration environment',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en-GB"
      className={[ui, arabic, bengali, gurmukhi, mono].map((f) => f.variable).join(' ')}
    >
      <body>
        {/* Skip link is the first focusable element on every view. */}
        <a href="#main" className="skip-link">
          Skip to main content
        </a>
        <main id="main">{children}</main>
      </body>
    </html>
  )
}
