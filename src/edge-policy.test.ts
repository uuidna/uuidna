// edge-policy — the headers every answer of the edge leaves with, and the inline styles a worker-rendered page may carry.
//
// Measured 2026-12-08 with the native audit (security suite) against https://uuidna.com: /analytics answered with no
// content-security-policy, frame-ancestors, referrer-policy or x-content-type-options, the one route of 500 that did; and
// the live receipts page sent the policy with an inline <style> that its `style-src 'self'` refuses, so a browser drew it
// unstyled. Held here: one policy, a declared style admitted by its SHA-256 and nothing else, and both pages wearing it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './boundary.js'
import { EDGE_POLICY, policyOf, securedHeaders, styleHashOf } from './edge-policy.js'
import { ANALYTICS_STYLE, analyticsResponse } from './analytics-handler.js'

const directive = (policy: string, name: string): string => policy.split('; ').find((d) => d.startsWith(`${name} `)) ?? ''
const inlineStyles = (html: string): string[] => [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]!)

test('a style is admitted by the base64 SHA-256 of its exact text, as CSP Level 3 writes a hash-source', () => {
  const css = 'body{margin:0}'
  assert.equal(styleHashOf(css), `'sha256-${createHash('sha256').update(css, 'utf8').digest('base64')}'`)
  assert.equal(styleHashOf('é{}'), `'sha256-${createHash('sha256').update('é{}', 'utf8').digest('base64')}'`, 'the text is hashed as UTF-8')
})

test('with no declared style the policy is the base policy; a declared style widens style-src alone', () => {
  assert.equal(policyOf(), EDGE_POLICY)
  const css = 'main{padding:0}'
  const widened = policyOf([css])
  assert.equal(directive(widened, 'style-src'), `style-src 'self' ${styleHashOf(css)}`)
  for (const name of ['default-src', 'script-src', 'img-src', 'connect-src', 'frame-ancestors', 'style-src-attr'])
    assert.equal(directive(widened, name), directive(EDGE_POLICY, name), `${name} is untouched`)
  assert.doesNotMatch(directive(widened, 'style-src'), /unsafe-inline/, 'never by opening style-src to every inline block')
})

test('every answer wears the five headers, and the policy names the styles it was given', () => {
  const h = securedHeaders(new Headers({ 'content-type': 'text/html; charset=utf-8' }), ['a{}'])
  assert.equal(h.get('content-type'), 'text/html; charset=utf-8', 'what the route set is kept')
  assert.equal(h.get('content-security-policy'), policyOf(['a{}']))
  assert.equal(h.get('x-content-type-options'), 'nosniff')
  assert.equal(h.get('x-frame-options'), 'SAMEORIGIN')
  assert.equal(h.get('referrer-policy'), 'strict-origin-when-cross-origin')
  assert.equal(h.get('permissions-policy'), 'camera=(), microphone=(), geolocation=(), payment=(), usb=()')
})

test('the analytics page answers with the policy, and its one inline style is the declared one the policy admits', () => {
  const res = analyticsResponse([])
  const policy = res.headers.get('content-security-policy') ?? ''
  assert.equal(policy, policyOf([ANALYTICS_STYLE]))
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
  return res.text().then((html) => assert.deepEqual(inlineStyles(html), [ANALYTICS_STYLE]))
})

test('the worker takes its policy from this module and admits the live page’s style by name, with no other inline style', () => {
  const src = readFileSync(join(ROOT, 'worker.js'), 'utf8')
  assert.match(src, /from '\.\/dist\/edge-policy\.js'/)
  assert.doesNotMatch(src, /h\.set\('content-security-policy'/, 'no second copy of the policy in the worker')
  assert.match(src, /<style>\$\{LIVE_STYLE\}<\/style>/)
  assert.match(src, /secured\(new Headers\(\{[^}]*\}\), \[LIVE_STYLE\]\)/)
  assert.equal((src.match(/<style>/g) ?? []).length, 1, 'the live page is the only page the worker renders with an inline style')
  assert.match(src, /analyticsLib\(\)\)\.handleAnalytics\(request, env\)/, 'the analytics route answers through the handler, which sets its policy')
})
