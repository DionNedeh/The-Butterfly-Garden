import assert from 'node:assert/strict'
import { X509Certificate } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { rootCertificates } from 'node:tls'
import test from 'node:test'
import { checkCopiedAssets, checkLicence, checkSync } from './check-play-release.mjs'

test('detects changed or orphaned chunks after sync and rejects PWA output', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'garden-sync-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const built = join(dir, 'built')
  const copied = join(dir, 'copied')
  for (const root of [built, copied]) {
    mkdirSync(join(root, 'assets'), { recursive: true })
    for (const name of ['index.html', 'assets/entry.js', 'webview-update.html'])
      writeFileSync(join(root, name), name)
  }
  writeFileSync(join(copied, 'cordova.js'), '')
  checkCopiedAssets(built, copied)
  writeFileSync(join(copied, 'assets/entry.js'), 'previous build')
  assert.throws(() => checkCopiedAssets(built, copied), /Stale synced asset/)
  writeFileSync(join(copied, 'assets/old.js'), '')
  assert.throws(() => checkCopiedAssets(built, copied), /Unexpected synced asset/)
  writeFileSync(join(built, 'sw.js'), '')
  assert.throws(() => checkCopiedAssets(built, copied), /Android web bundle/)
})

const resource = (value) =>
  `<resources><string name="garden_pass_licence_key">${value}</string></resources>`

test('only an explicit first-upload setup build can have an empty licence key', () => {
  assert.throws(() => checkLicence(resource('')), /Missing/)
  assert.throws(() => checkLicence(resource('  '), false), /Missing/)
  checkLicence(resource(''), true)
  assert.throws(() => checkLicence('<resources/>', true), /exactly one/)
  assert.throws(() => checkLicence(resource('invalid'), true), /regular billing/)
  assert.throws(() => checkLicence(resource('invalid'), false), /RSA/)
})

test('checks RSA public key encoding without generating or storing any key', () => {
  // Exercise the format with an unrelated public certificate shipped by Node.
  const key = rootCertificates.map((pem) => new X509Certificate(pem).publicKey)
    .find((candidate) => candidate.asymmetricKeyType === 'rsa')
  const encoded = key.export({ format: 'der', type: 'spki' }).toString('base64')
  checkLicence(resource(encoded), false)
  assert.throws(() => checkLicence(resource(encoded + '!'), false), /RSA/)
  assert.throws(() => checkLicence(resource(encoded), true), /regular billing/)
})

test('requires the synced Android bundle, local origin and WebView page', () => {
  const config = {
    appId: 'io.github.dionnedeh.butterflygarden',
    webDir: 'dist-android',
    server: { errorPath: 'webview-update.html' },
    android: { minWebViewVersion: 111 },
  }
  const page = 'Android System WebView'
  checkSync(config, page)
  assert.throws(() => checkSync(config, ''), /synced/)
  assert.throws(() => checkSync({ ...config, webDir: 'dist' }, page), /synced/)
  assert.throws(() => checkSync({ ...config, server: { ...config.server, url: 'https://example.org' } }, page), /synced/)
})
