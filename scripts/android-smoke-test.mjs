#!/usr/bin/env node
// Installs the debug APK on a running Android emulator and walks through a
// first launch, the way a new gardener would, saving a screenshot at each
// step. Run by android.yml's emulator job; needs `adb` on PATH, one device
// attached, and Node 22+ (for its built-in WebSocket).
//
//   node scripts/android-smoke-test.mjs <app-debug.apk> <output dir>
//
// The page is driven through the WebView's DevTools socket, which only a
// debug build opens, so this never runs against a release build.
//
// It fails when:
// - the app crashes, stops responding, or never shows its first screen;
// - the onboarding does not lead to the garden;
// - the page throws an uncaught error;
// - the page asks for anything from the network: the garden runs entirely
//   from the APK, so every request must stay on Capacitor's own origin;
// - the garden is gone after the back gesture or a cold restart.
import { execFile, execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { connectDevTools } from './android-devtools.mjs'

const [apk, outDir] = process.argv.slice(2)
if (!apk || !outDir) {
  console.error('usage: node scripts/android-smoke-test.mjs <apk> <output dir>')
  process.exit(2)
}

const PACKAGE = 'io.github.dionnedeh.butterflygarden'
const ACTIVITY = `${PACKAGE}/.MainActivity`
// Capacitor serves the bundled app from this origin (capacitor.config.ts).
const APP_ORIGIN = 'https://localhost'
const DEVTOOLS_PORT = 9222
const GARDEN_NAME = 'Sunlit Sanctuary'

mkdirSync(outDir, { recursive: true })

const problems = []
const consoleErrors = []
const offDeviceRequests = new Set()
const adbOptions = { encoding: 'utf8', maxBuffer: 64 << 20 }
let stopLogcat

function adb(...args) {
  return execFileSync('adb', args, { ...adbOptions, timeout: 90_000 })
}

// Keep a host-side copy in case the whole emulator goes away before logcat -d.
function followLogcat() {
  const { promise, resolve } = Promise.withResolvers()
  const child = execFile(
    'adb',
    ['logcat', '-v', 'threadtime'],
    adbOptions,
    (_error, stdout) => resolve(stdout),
  )
  return () => {
    child.kill()
    return promise
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function poll(what, check, timeoutMs = 60_000, everyMs = 1_000) {
  const until = Date.now() + timeoutMs
  for (;;) {
    const value = await check()
    if (value) return value
    if (Date.now() > until) throw new Error(`Timed out waiting for ${what}`)
    await sleep(everyMs)
  }
}

function screenshot(name) {
  const png = execFileSync('adb', ['exec-out', 'screencap', '-p'], {
    maxBuffer: 64 << 20,
    timeout: 15_000,
  })
  writeFileSync(join(outDir, `${name}.png`), png)
  console.log(`Saved ${name}.png`)
}

function appPid() {
  try {
    return adb('shell', 'pidof', PACKAGE).trim().split(/\s+/)[0] || ''
  } catch {
    return ''
  }
}

function resumedActivity() {
  return adb('shell', 'dumpsys', 'activity', 'activities')
    .split('\n')
    .find((line) => /topResumedActivity|mResumedActivity/.test(line)) ?? ''
}

/** A DevTools connection to the app's WebView page. */
async function connectToPage() {
  const pid = await poll('the app to start', () => appPid(), 60_000)
  const socket = `webview_devtools_remote_${pid}`
  await poll(
    "the WebView's DevTools socket",
    () => adb('shell', 'cat', '/proc/net/unix').includes(`@${socket}`),
    60_000,
  )
  adb('forward', `tcp:${DEVTOOLS_PORT}`, `localabstract:${socket}`)
  const target = await poll(
    'the garden page to load',
    async () => {
      try {
        const response = await fetch(`http://127.0.0.1:${DEVTOOLS_PORT}/json`, {
          signal: AbortSignal.timeout(5_000),
        })
        const targets = await response.json()
        return targets.find(
          (t) => t.type === 'page' && t.url.startsWith(APP_ORIGIN),
        )
      } catch {
        return undefined
      }
    },
    60_000,
  )

  console.log(`Connecting to WebView in app process ${pid}`)
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  const send = await connectDevTools(ws, (message) => {
    if (message.method === 'Runtime.exceptionThrown') {
      const { exceptionDetails } = message.params
      problems.push(
        `Uncaught error in the page: ${
          exceptionDetails.exception?.description ?? exceptionDetails.text
        }`,
      )
    } else if (
      message.method === 'Runtime.consoleAPICalled' &&
      message.params.type === 'error'
    ) {
      consoleErrors.push(
        message.params.args.map((a) => a.value ?? a.description).join(' '),
      )
    } else if (message.method === 'Network.requestWillBeSent') {
      const { url } = message.params.request
      if (!/^(data:|blob:)/.test(url) && new URL(url).origin !== APP_ORIGIN) {
        offDeviceRequests.add(url)
      }
    }
  })
  await send('Runtime.enable')
  await send('Network.enable')
  console.log('WebView runtime and network monitoring active')

  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    })
    if (exceptionDetails) throw new Error(exceptionDetails.text)
    return result.value
  }

  return {
    evaluate,
    close: () => ws.close(),
    /** Whether a heading with this text is on the page. */
    hasHeading: (text) =>
      evaluate(
        `[...document.querySelectorAll('h1,h2,h3')].some((h) => h.textContent.includes(${JSON.stringify(text)}))`,
      ),
    /** Taps the visible button whose text starts with `label`. */
    async tapButton(label, nextHeading) {
      await poll(`the "${label}" button`, () =>
        evaluate(`(() => {
          const button = [...document.querySelectorAll('button')].find(
            (b) => b.offsetParent !== null &&
              b.textContent.trim().toLowerCase().startsWith(${JSON.stringify(label.toLowerCase())}),
          )
          if (!button) return false
          button.scrollIntoView({ block: 'center' })
          button.click()
          return true
        })()`),
      )
      console.log(`Tapped "${label}"`)
      if (nextHeading) {
        await poll(`the "${nextHeading}" screen`, () => this.hasHeading(nextHeading))
        // WebView can update its DOM while Android is still displaying the
        // previous screen. Allow a paint before the capture's settling delay.
        await evaluate(`new Promise(resolve => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))
        })`)
      }
      await sleep(1_500)
    },
  }
}

async function main() {
  console.log(`Installing ${apk}`)
  adb('install', '-r', apk)
  adb('logcat', '-c')
  stopLogcat = followLogcat()

  // 1. First launch: the welcome screen.
  console.log('Launching the app and waiting for the welcome screen')
  adb('shell', 'am', 'start', '-W', '-n', ACTIVITY)
  let page = await connectToPage()
  await poll('the welcome screen', () =>
    page.evaluate(
      `[...document.querySelectorAll('button')].some((b) => /enter the garden/i.test(b.textContent))`,
    ),
  )
  if (!(await page.evaluate(`document.documentElement.classList.contains('android-app')`))) {
    problems.push('The page is not running as the Android build (no android-app class).')
  }
  await sleep(2_000)
  screenshot('01-welcome')

  // 2. Through the onboarding to the garden, as e2e/android.spec.ts does.
  await page.tapButton('Enter the garden', 'What shall we call this place?')
  await poll('the editable garden name', () =>
    page.evaluate(`(() => {
      const input = document.querySelector('form input[required]')
      if (!input || input.readOnly || input.disabled) return false
      if (input.value !== ${JSON.stringify(GARDEN_NAME)}) return false
      input.scrollIntoView({ block: 'nearest' })
      const { x, y, width, height } = input.getBoundingClientRect()
      return document.elementFromPoint(x + width / 2, y + height / 2) === input
    })()`),
  )
  // On the emulator the first native frame of this form has taken over
  // 3.5 seconds, even after WebView reported the new layout. Give Android
  // time to present it before asking SurfaceFlinger for a screenshot.
  await sleep(4_000)
  screenshot('02-name-the-garden')
  await page.tapButton('Meet your garden guide')
  await page.tapButton('Skip for now', 'Here is how your sanctuary grows')
  screenshot('03-first-seeds')
  await page.tapButton('Plant my first seeds')
  await poll('the garden', () => page.hasHeading(GARDEN_NAME), 30_000)
  await sleep(3_000)
  screenshot('04-garden')

  // 3. The back gesture from the garden sends the app to the background;
  // opening it again shows the same garden.
  // A welcome dialog may be open over the garden; back closes that first.
  await poll(
    'the app to go to the background',
    async () => {
      adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')
      await sleep(2_000)
      return !resumedActivity().includes(PACKAGE)
    },
    20_000,
    0,
  )
  adb('shell', 'am', 'start', '-W', '-n', ACTIVITY)
  await poll('the garden after coming back', () => page.hasHeading(GARDEN_NAME), 30_000)
  await sleep(1_500)
  screenshot('05-back-and-return')

  // 4. A cold start keeps the garden: it was saved on the device.
  page.close()
  adb('shell', 'am', 'force-stop', PACKAGE)
  await sleep(1_000)
  adb('shell', 'am', 'start', '-W', '-n', ACTIVITY)
  page = await connectToPage()
  await poll('the garden after a cold start', () => page.hasHeading(GARDEN_NAME), 60_000)
  await sleep(3_000)
  screenshot('06-cold-start')
  page.close()
}

try {
  await main()
} catch (error) {
  problems.push(error.message)
  try {
    screenshot('failure')
  } catch {
    // The device itself may be gone; the log below still says why.
  }
}

let log = (await stopLogcat?.()) ?? ''
try {
  // Unlike an APK install, a log dump should never wait for a new device.
  log = execFileSync('adb', ['logcat', '-d', '-v', 'threadtime'], {
    ...adbOptions,
    timeout: 10_000,
  })
} catch (error) {
  problems.push(`Could not read final device log: ${error.message}`)
}
writeFileSync(join(outDir, 'logcat.txt'), log)
if (log.includes(`Process: ${PACKAGE}, PID`)) {
  problems.push('The app crashed: see FATAL EXCEPTION in logcat.txt.')
}
if (log.includes(`ANR in ${PACKAGE}`)) {
  problems.push('The app stopped responding (ANR): see logcat.txt.')
}
for (const url of offDeviceRequests) {
  problems.push(`The page asked the network for ${url}`)
}

const report = [
  problems.length ? 'FAILED' : 'PASSED',
  ...problems.map((p) => `- ${p}`),
  '',
  `Console errors (${consoleErrors.length}), reported but not failing:`,
  ...consoleErrors.map((e) => `- ${e}`),
].join('\n')
writeFileSync(join(outDir, 'report.txt'), `${report}\n`)
console.log(report)
process.exit(problems.length ? 1 : 0)
