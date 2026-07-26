/**
 * Surfaces the pathname to server components.
 *
 * The demo layout needs to know which screen is active in order to highlight
 * the nav, and a layout receives no pathname of its own. A header set here is
 * the least surprising way to get one — the alternative is making the whole
 * shell a client component, which would ship the nav data to the browser for
 * no benefit.
 */
import { NextResponse, type NextRequest } from 'next/server'

export const config = { matcher: '/demo/:path*' }

export function middleware(request: NextRequest) {
  const headers = new Headers(request.headers)
  headers.set('x-pathname', request.nextUrl.pathname)
  return NextResponse.next({ request: { headers } })
}
