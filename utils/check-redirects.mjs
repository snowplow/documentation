#!/usr/bin/env node
/**
 * Check that every page main serves still resolves with this branch's changes.
 *
 * A page that moves or goes away needs a rule in worker/redirects.js, so links
 * to it from snowplow.io, search results, and bookmarks keep working. For each
 * page that has no rule, this prints the rule to add.
 *
 *   yarn check:redirects
 */
import { execFileSync } from 'node:child_process'
import { loadSite, loadSiteAt } from './site-urls.mjs'

const base = git('merge-base', 'origin/main', 'HEAD')
const main = await loadSiteAt(base)
const branch = await loadSite('.')

const broken = [...main.pages.keys()]
  .sort()
  .map((url) => branch.resolve(url))
  .filter(({ outcome }) => outcome !== 'served')

if (broken.length === 0) {
  console.log(`All ${main.pages.size} pages on main still resolve.`)
} else {
  process.exitCode = 1
  report(broken)
}

function report(failures) {
  console.log('These pages on main no longer resolve on this branch:\n')
  for (const { chain, outcome } of failures) {
    console.log(`  ${explain(chain, outcome)}`)
  }

  const withoutRule = failures
    .filter(({ chain }) => chain.length === 1)
    .map(({ chain: [url] }) => url)
  if (withoutRule.length === 0) return

  console.log(
    '\nAdd these rules to fallbackRules in worker/redirects.js. Each target' +
      " is the page's new URL if it moved, or its nearest parent page." +
      ' Change a target if a closer page exists.\n'
  )
  for (const [url, target] of suggestTargets(withoutRule)) {
    console.log(`  ['${url}', '${target}', 301],`)
  }
}

function explain([url, ...redirects], outcome) {
  if (redirects.length === 0) return `${url} has no redirect rule`
  if (outcome === 'too-many-redirects') return `${url} redirects too many times`
  return `${url} redirects to ${redirects.join(' → ')}, which 404s`
}

// A moved page's target is its URL on this branch. Any other page's target is
// its nearest parent page.
function suggestTargets(urls) {
  const urlOnBranch = new Map(
    [...branch.pages].map(([url, file]) => [file, url])
  )
  const renamedTo = new Map(
    git('diff', '--name-status', '--find-renames', '--diff-filter=R', base)
      .split('\n')
      .filter(Boolean)
      .map((line) => line.split('\t').slice(1))
  )
  return urls.map((url) => {
    const file = main.pages.get(url)
    const movedTo = urlOnBranch.get(renamedTo.get(file) ?? file)
    return [url, movedTo ?? nearestParentPage(url)]
  })
}

function nearestParentPage(url) {
  const parent = url.replace(/[^/]+\/$/, '')
  if (parent === '/' || branch.pages.has(parent)) return parent
  return nearestParentPage(parent)
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}
