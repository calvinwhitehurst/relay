import type { NextConfig } from 'next'

/**
 * Portability rule (CLAUDE.md): nothing may depend on a host-specific
 * primitive. No Vercel or Firebase adapters here — host-specific config lives
 * in firebase.json or vercel.json only.
 *
 * Every route handler runs on the Node runtime. There is no `edge` runtime
 * anywhere in this codebase; tests/invariants/portability.test.ts fails the
 * build if one appears.
 */
const nextConfig: NextConfig = {
  reactStrictMode: true,

  // The needs record must never be served from a cache. Route-level opt-outs
  // are the first line of defence; the load-bearing one is the version check at
  // the safety gate, because opt-outs get forgotten in a refactor.
  // See docs/decisions.md Q11.
  experimental: {
    staleTimes: { dynamic: 0, static: 0 },
  },
}

export default nextConfig
