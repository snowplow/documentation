/**
 * The URLs docs.snowplow.io serves from one copy of this repo: the page each
 * source file becomes, and where worker/redirects.js sends everything else.
 *
 * Page URLs follow the routing of the content plugins in docusaurus.config.ts.
 * `yarn check:page-urls` compares them with a real build.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, posix } from 'node:path'

// Each docs plugin serves its folder at the URL of the same name
const DOCS_FOLDERS = ['docs', 'tutorials', 'release-notes']
const PAGES_FOLDER = 'src/pages'
const REDIRECTS_FILE = 'worker/redirects.js'

// Redirects to another site leave this check's scope
const SITE = 'https://docs.snowplow.io'

// Googlebot follows at most 10 redirects in a chain
const MAX_REDIRECTS = 10

/**
 * Load the site that a git commit serves.
 */
export async function loadSiteAt(ref) {
  const root = mkdtempSync(join(tmpdir(), 'site-urls-'))
  const archive = join(root, 'source.tar')
  const sources = [...DOCS_FOLDERS, PAGES_FOLDER, REDIRECTS_FILE]
  try {
    execFileSync('git', ['archive', '-o', archive, ref, '--', ...sources])
    execFileSync('tar', ['-xf', archive, '-C', root])
    return await loadSite(root)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

/**
 * Load the site that a folder of this repo serves.
 *
 * `pages` maps each page URL to its source file. `resolve(url)` follows
 * redirects in the order worker/index.js applies them. It returns the chain of
 * URLs it visits and its outcome: served, not-found, or too-many-redirects.
 */
export async function loadSite(root) {
  const pages = new Map()
  for (const folder of DOCS_FOLDERS) {
    for (const file of sourceFiles(root, folder, /\.mdx?$/)) {
      const source = readFileSync(join(root, folder, file), 'utf8')
      // Production builds leave out drafts
      if (frontMatter(source, 'draft')?.toLowerCase() === 'true') continue
      pages.set(docUrl(folder, file, source), posix.join(folder, file))
    }
  }
  for (const file of sourceFiles(root, PAGES_FOLDER, /\.(mdx?|[jt]sx?)$/)) {
    pages.set(pageUrl(file), posix.join(PAGES_FOLDER, file))
  }

  const redirects = await importSource(
    readFileSync(join(root, REDIRECTS_FILE), 'utf8')
  )
  return { pages, resolve: (url) => resolve(url, pages, redirects) }
}

function resolve(url, pages, { findForcedRedirect, findFallbackRedirect }) {
  const isPage = (path) => pages.has(path) || pages.has(`${path}/`)
  const chain = [url]
  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
    const target = new URL(chain.at(-1), SITE)
    if (target.origin !== SITE) return { chain, outcome: 'served' }
    const path = target.pathname
    const redirect =
      findForcedRedirect(path) ??
      (isPage(path) ? null : findFallbackRedirect(path))
    if (!redirect) {
      return { chain, outcome: isPage(path) ? 'served' : 'not-found' }
    }
    chain.push(redirect.to)
  }
  return { chain, outcome: 'too-many-redirects' }
}

// Files the plugin turns into pages: Docusaurus skips any path segment that
// starts with an underscore
function sourceFiles(root, folder, pattern) {
  return readdirSync(join(root, folder), { recursive: true }).filter(
    (file) =>
      pattern.test(file) &&
      !file.split('/').some((segment) => segment.startsWith('_'))
  )
}

function docUrl(folder, file, source) {
  const dir = posix.dirname(file)
  const name = posix.basename(file).replace(/\.mdx?$/, '')
  const slug = frontMatter(source, 'slug')
  if (slug) {
    const route = slug.startsWith('/') ? slug : posix.join(dir, slug)
    return withTrailingSlash(posix.join('/', folder, route))
  }
  const id = frontMatter(source, 'id') ?? name
  const isFolderIndex =
    /^(index|readme)$/i.test(name) || name === posix.basename(dir)
  return withTrailingSlash(
    posix.join('/', folder, dir, isFolderIndex ? '' : id)
  )
}

function pageUrl(file) {
  const route = file.replace(/\.\w+$/, '').replace(/(^|\/)index$/, '')
  return withTrailingSlash(posix.join('/', route))
}

// Reads a one-line YAML value: quoted, or plain up to its comment
function frontMatter(source, key) {
  const block = source.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? ''
  const value = block.match(new RegExp(`^${key}:(.*)$`, 'm'))?.[1].trim()
  const quoted = value?.match(/^(["'])(.*?)\1/)
  return quoted ? quoted[2] : value?.replace(/\s+#.*$/, '')
}

function withTrailingSlash(path) {
  return path.endsWith('/') ? path : `${path}/`
}

// Importing from source spares Node guessing the module type of a .js file in
// a CommonJS package. worker/redirects.js has no imports, so it runs alone.
function importSource(source) {
  return import(`data:text/javascript,${encodeURIComponent(source)}`)
}
