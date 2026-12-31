import { createHash, createPublicKey } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'

const main = new URL('../android/app/src/main/', import.meta.url)
const read = (file) => readFileSync(new URL(file, main), 'utf8')

// This proves only that the app can parse the public key. Only a purchase
// from the right Play listing can confirm that it belongs to this app.
export function checkLicence(xml, setupOnly) {
  const { document } = new JSDOM(xml, { contentType: 'application/xml' }).window
  const keys = document.querySelectorAll('resources > string[name="garden_pass_licence_key"]')
  if (keys.length !== 1 || keys[0].childElementCount)
    throw new Error('Expected exactly one Garden Pass licence key string.')
  const encoded = keys[0].textContent.trim()
  if (!encoded) {
    if (setupOnly) return
    throw new Error('Missing Play public licence key in garden_pass.xml. Garden Pass cannot be sold.')
  }
  if (setupOnly) throw new Error('A key is present. Use the regular billing build.')

  const der = Buffer.from(encoded, 'base64')
  try {
    const key = createPublicKey({ key: der, format: 'der', type: 'spki' })
    if (key.asymmetricKeyType === 'rsa' && key.export({ format: 'der', type: 'spki' }).toString('base64') === encoded)
      return
  } catch {
    // Never print the contents of a misconfigured resource in CI.
  }
  throw new Error('Expected the Play Console RSA public licence key on one line.')
}

export function checkSync(config, fallback) {
  if (config.appId !== 'io.github.dionnedeh.butterflygarden' ||
      config.webDir !== 'dist-android' || config.server?.url ||
      config.android?.minWebViewVersion !== 111 ||
      config.server?.errorPath !== 'webview-update.html' ||
      !fallback.includes('Android System WebView')) {
    throw new Error('Unexpected synced Android configuration or missing WebView update page.')
  }
}

// Capacitor generates two Cordova shims. Everything Vite built must be an
// exact copy, and the copied directory must contain no stale chunks.
export function checkCopiedAssets(built, copied) {
  const list = (dir) => readdirSync(dir, { recursive: true })
    .filter((path) => statSync(join(dir, path)).isFile())
  const files = new Set(list(built))
  if (!files.has('index.html') || !files.has('webview-update.html') ||
      files.has('sw.js') || files.has('manifest.webmanifest')) {
    throw new Error('Expected a fresh Android web bundle.')
  }
  for (const path of list(copied)) {
    if (!files.has(path) && path !== 'cordova.js' && path !== 'cordova_plugins.js')
      throw new Error(`Unexpected synced asset: ${path}`)
  }
  for (const path of files) {
    if (!readFileSync(join(built, path)).equals(readFileSync(join(copied, path))))
      throw new Error(`Stale synced asset: ${path}`)
  }
  const index = createHash('sha256').update(readFileSync(join(built, 'index.html'))).digest('hex')
  console.log(`${files.size} Android assets match. index.html SHA-256 ${index}`)
}

if (import.meta.main) {
  checkSync(JSON.parse(read('assets/capacitor.config.json')), read('assets/public/webview-update.html'))
  checkCopiedAssets(
    fileURLToPath(new URL('../dist-android/', import.meta.url)),
    fileURLToPath(new URL('assets/public/', main)),
  )
  if (process.argv[2] === '--sync-only') process.exit(0)
  const setupOnly = process.env.PLAY_SETUP_ONLY === 'true'
  checkLicence(read('res/values/garden_pass.xml'), setupOnly)
  console.log(setupOnly
    ? 'Setup only. Garden Pass is disabled. Do not promote this bundle.'
    : 'Play public key and Android sync checks passed. Verify purchases on a licence tester device.')
}
