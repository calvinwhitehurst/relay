import { allChannels, specVersion, eventNames } from '@/lib/blueprint/loader'

// The needs record must never be served from a cache (docs/decisions.md Q11).
export const dynamic = 'force-dynamic'

export default function Home() {
  return (
    <section>
      <h1>Relay</h1>
      <p>
        Blueprint {specVersion} loaded: {allChannels().length} channels,{' '}
        {eventNames().length} events.
      </p>
      <p>Phase 0 scaffold. No screens built yet.</p>
    </section>
  )
}
