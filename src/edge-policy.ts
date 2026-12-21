// edge-policy — THE POLICY EVERY ANSWER LEAVES WITH, one declaration for worker.js and for every handler that renders a
// page itself (analytics-handler). Pure: no fetch, no clock; the hash is this tree's own SHA-256.
//
// A STYLESHEET IS AN EXFILTRATION CHANNEL, not only a decoration. Injected CSS needs no JavaScript to steal: an attribute
// selector plus `background-image: url(https://elsewhere/?k=...)` sends a value out on the strength of the browser
// matching a rule. style-src 'self' with img-src limited to self, data: and blob: closes the channel outright: an
// injected <style> never parses and an injected url() never leaves. A page the edge renders itself declares its one
// style as a constant and the policy admits exactly that text by its SHA-256 (CSP Level 3 hash-source), so the page
// keeps its look and an injected block still never parses.
//
// WHAT IS HONEST ABOUT script-src. Three inline <script> blocks ship on every SSG page and their content differs per
// page, so they cannot be hashed centrally and a static asset cannot carry a nonce. script-src therefore still admits
// 'unsafe-inline' and is the one weak leg of this policy; every other directive binds.
//
// THE REST IS MEASURED, NOT COPIED. style-src-attr admits 'unsafe-inline' because the pages render 39 style attributes;
// img-src and media-src admit blob: because five components mint object URLs; connect-src is 'self' because no component
// fetches an off-origin target. HSTS is deliberately NOT set: it is a commitment a browser remembers and this tree does
// not get to make it on the owner's behalf.
import { sha256 } from './sha256.js'

export const EDGE_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  "style-src 'self'",
  "style-src-attr 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "connect-src 'self'",
  "script-src 'self' 'unsafe-inline'",
].join('; ')

/** styleHashOf(css) → the CSP hash-source of that exact text: 'sha256-<base64 of its UTF-8 SHA-256>' */
export function styleHashOf(css: string): string {
  const bytes = sha256(new TextEncoder().encode(css))
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return `'sha256-${btoa(binary)}'`
}

/** policyOf(styles) → the edge policy with style-src admitting each declared style by its hash, and nothing else */
export function policyOf(styles: readonly string[] = []): string {
  if (!styles.length) return EDGE_POLICY
  return EDGE_POLICY.replace("style-src 'self'", `style-src 'self' ${styles.map(styleHashOf).join(' ')}`)
}

/** securedHeaders(h, styles) → h, wearing the policy and the four headers beside it */
export function securedHeaders(h: Headers, styles: readonly string[] = []): Headers {
  h.set('content-security-policy', policyOf(styles))
  // the browser must not sniff past a declared type — the media type IS the contract
  h.set('x-content-type-options', 'nosniff')
  h.set('x-frame-options', 'SAMEORIGIN')
  // a theorem URL is a content address; a full-URL referrer hands it to every outbound link's host
  h.set('referrer-policy', 'strict-origin-when-cross-origin')
  h.set('permissions-policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()')
  return h
}
