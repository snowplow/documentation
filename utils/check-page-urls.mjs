#!/usr/bin/env node
/**
 * Check that site-urls.mjs maps source files to the pages the build makes, so
 * check-redirects.mjs sees every page. Run it after `yarn build`.
 *
 *   yarn check:page-urls
 */
import { readdirSync } from 'node:fs'
import { loadSite } from './site-urls.mjs'

// Pages Docusaurus makes without a source file in this repo
const GENERATED = new Set(['/404.html', '/blog/', '/search/'])

const built = new Set(
  readdirSync('build', { recursive: true })
    .filter((file) => file.endsWith('.html'))
    .map((file) => `/${file.replace(/(^|\/)index\.html$/, '$1')}`)
)
const { pages } = await loadSite('.')

const unmapped = [...built]
  .filter((url) => !pages.has(url) && !GENERATED.has(url))
  .sort()
const unbuilt = [...pages.keys()].filter((url) => !built.has(url)).sort()

if (unmapped.length + unbuilt.length === 0) {
  console.log(`All ${built.size} built pages match their source files.`)
} else {
  process.exitCode = 1
  console.log('utils/site-urls.mjs and the build disagree on these pages:\n')
  for (const url of unmapped) {
    console.log(`  ${url} is built, but no source file maps to it`)
  }
  for (const url of unbuilt) {
    console.log(`  ${url} is mapped from ${pages.get(url)}, but not built`)
  }
  console.log(
    '\nUpdate utils/site-urls.mjs to match the routing in docusaurus.config.ts.'
  )
}
