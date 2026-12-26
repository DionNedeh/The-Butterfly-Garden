// app.spec.ts takes several minutes per device. Keep each copy on its own
// runner and put the slower visual comparisons alongside the Android suite.
import { deepStrictEqual, strictEqual } from 'node:assert'
import { execFileSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const visual = String.raw`visual\.spec\.ts`
const groups = {
  desktop: ['--project=desktop-chromium', '--grep-invert', visual],
  mobile: ['--project=mobile-chromium', '--grep-invert', visual],
  'android-visual': ['--grep', `android-webview|${visual}`],
}
const cli = fileURLToPath(import.meta.resolve('@playwright/test/cli'))

// Use Playwright's own discovery so a new test or project cannot silently
// disappear. Keep duplicate entries when comparing the two sorted lists.
function inventory(args) {
  const output = execFileSync(process.execPath, [cli, 'test', ...args, '--list', '--reporter=json'], {
    encoding: 'utf8',
    maxBuffer: 16 << 20,
  })
  const cases = []
  function visit(suite, parents) {
    const path = [...parents, suite.title]
    for (const spec of suite.specs) {
      for (const test of spec.tests) {
        cases.push(JSON.stringify([test.projectName, spec.file, ...path, spec.title]))
      }
    }
    for (const child of suite.suites ?? []) visit(child, path)
  }
  for (const suite of JSON.parse(output).suites) visit(suite, [])
  return cases
}

const group = process.argv[2]
if (group === '--check') {
  const full = inventory([])
  const split = Object.entries(groups).flatMap(([name, args]) => {
    const cases = inventory(args)
    console.log(`${name}: ${cases.length} cases`)
    return cases
  })
  deepStrictEqual(split.sort(), full.sort())
  console.log(`All ${full.length} Playwright cases accounted for.`)
} else {
  if (process.env.GROUP_COUNT) {
    strictEqual(Number(process.env.GROUP_COUNT), Object.keys(groups).length, 'Unexpected CI matrix size')
  }
  if (!Object.hasOwn(groups, group)) throw new Error(`Unknown Playwright group: ${group}`)
  const result = spawnSync(process.execPath, [cli, 'test', ...groups[group]], { stdio: 'inherit' })
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
}
