/**
 * Structural accessibility audit across every demo route.
 *
 * Not a substitute for a screen reader or a person, and it does not pretend to
 * be. It catches the structural failures that are cheap to introduce and
 * invisible in a browser: a button with no accessible name, a control with no
 * label, an image with no alt, a heading level skipped, a landmark missing.
 *
 * WCAG 2.2 AA is a hard requirement here, including on the sandbox itself. An
 * inaccessible demo of an accessibility product is an argument against the
 * product, and the first thing an informed visitor will check.
 *
 * Run: npm run audit:a11y   (with the server running)
 */
const BASE = process.env.AUDIT_BASE ?? 'http://localhost:3141'

const ROUTES = [
  '/demo', '/demo/admin', '/demo/thread', '/demo/comparison', '/demo/letter',
  '/demo/video', '/demo/queue', '/demo/researcher', '/demo/renditions',
  '/demo/ladder', '/demo/correction',
]

interface Finding {
  route: string
  rule: string
  detail: string
}

const strip = (html: string) =>
  html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '')

const tags = (html: string, name: string): string[] =>
  [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map((m) => m[0])

const attr = (tag: string, name: string): string | null =>
  tag.match(new RegExp(`${name}="([^"]*)"`, 'i'))?.[1] ?? null

/**
 * Text between an opening tag and the next matching close.
 *
 * Approximate — it does not handle nesting of the same element. That is fine
 * for what this checks, which is whether an accessible name exists at all.
 */
const innerText = (html: string, openTag: string, name: string): string => {
  const start = html.indexOf(openTag)
  if (start < 0) return ''
  const end = html.indexOf(`</${name}>`, start)
  return html
    .slice(start + openTag.length, end < 0 ? undefined : end)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Whether a control sits inside a <label>, which labels it without a `for`. */
const wrappedInLabel = (html: string, tag: string): boolean => {
  const at = html.indexOf(tag)
  if (at < 0) return false
  const before = html.slice(0, at)
  const openedAt = before.lastIndexOf('<label')
  if (openedAt < 0) return false
  // Open only if no </label> closed it between there and here.
  return before.indexOf('</label>', openedAt) < 0
}

const audit = (route: string, raw: string): Finding[] => {
  const html = strip(raw)
  const found: Finding[] = []
  const add = (rule: string, detail: string) => found.push({ route, rule, detail })

  if (!/<main\b/i.test(html)) add('landmark', 'no <main>')
  if (!/<h1\b/i.test(html)) add('heading', 'no <h1>')
  const h1s = tags(html, 'h1').length
  if (h1s > 1) add('heading', `${h1s} <h1> elements — a page has one`)
  if (!/<html[^>]*lang="[a-z]{2}/i.test(html)) add('lang', 'no lang on <html>')
  if (!/skip-link|Skip to main/i.test(html)) add('skip-link', 'no skip link')

  // A skipped heading level is a broken outline for anyone navigating by
  // heading, which is how most screen reader users navigate a page.
  const levels = [...html.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]))
  for (let i = 1; i < levels.length; i += 1) {
    if (levels[i]! - levels[i - 1]! > 1) {
      add('heading-order', `h${levels[i - 1]} followed by h${levels[i]}`)
      break
    }
  }

  for (const tag of tags(html, 'button')) {
    const name = attr(tag, 'aria-label') ?? attr(tag, 'title') ?? innerText(html, tag, 'button')
    if (!name) add('button-name', `no accessible name: ${tag.slice(0, 80)}`)
  }

  for (const tag of [...tags(html, 'input'), ...tags(html, 'select'), ...tags(html, 'textarea')]) {
    if (/type="(hidden|submit|button)"/i.test(tag)) continue
    const id = attr(tag, 'id')
    const labelled =
      attr(tag, 'aria-label') ??
      attr(tag, 'aria-labelledby') ??
      attr(tag, 'placeholder') ??
      (id && new RegExp(`<label[^>]*for="${id}"`, 'i').test(html) ? 'for' : null) ??
      // A control wrapped in its label needs no `for`, and is common enough
      // that missing it makes this audit cry wolf on correct markup.
      (wrappedInLabel(html, tag) ? 'wrapped' : null)
    if (!labelled) add('control-label', `unlabelled control: ${tag.slice(0, 80)}`)
  }

  for (const tag of tags(html, 'img')) {
    if (attr(tag, 'alt') === null) add('img-alt', `no alt: ${tag.slice(0, 80)}`)
  }

  for (const tag of tags(html, 'a')) {
    const name = attr(tag, 'aria-label') ?? innerText(html, tag, 'a')
    if (!name) add('link-name', `no accessible name: ${tag.slice(0, 80)}`)
  }

  for (const tag of tags(html, 'table')) {
    const start = html.indexOf(tag)
    const table = html.slice(start, html.indexOf('</table>', start))
    if (!/<caption/i.test(table)) add('table-caption', 'data table with no <caption>')
    if (!/scope="col"/i.test(table)) add('table-scope', 'no scope="col" headers')
  }

  // Non-Latin text needs a lang so a screen reader switches voice. Urdu read
  // by an English synthesiser is not a rendition anyone can use, which is the
  // product's own argument turned on itself.
  const text = html.replace(/<[^>]+>/g, ' ')
  if (/[؀-ۿঀ-৿਀-੿]/.test(text) && !/lang="(ur|bn|pa|ar)"/i.test(html)) {
    add('lang-switch', 'non-Latin script with no lang attribute marking it')
  }

  return found
}

const main = async () => {
  const all: Finding[] = []
  for (const route of ROUTES) {
    const response = await fetch(`${BASE}${route}`)
    if (!response.ok) {
      all.push({ route, rule: 'http', detail: `returned ${response.status}` })
      continue
    }
    all.push(...audit(route, await response.text()))
  }

  if (!all.length) {
    console.log(`\n  ${ROUTES.length} routes audited, no structural findings.\n`)
    return
  }

  const byRoute = new Map<string, Finding[]>()
  for (const finding of all) {
    byRoute.set(finding.route, [...(byRoute.get(finding.route) ?? []), finding])
  }
  for (const [route, findings] of byRoute) {
    console.log(`\n${route}`)
    for (const f of findings) console.log(`  ${f.rule.padEnd(15)} ${f.detail}`)
  }
  console.log(`\n  ${all.length} finding(s) across ${byRoute.size} route(s).\n`)
  process.exit(1)
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
