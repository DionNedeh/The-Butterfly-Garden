import { afterEach, describe, expect, it, vi } from 'vitest'

/**
 * The notes are built when the module loads, from the build's platform, so
 * each case loads them afresh under the platform it is about.
 */
async function notesFor(platform: 'web' | 'android') {
  vi.resetModules()
  vi.stubEnv('VITE_PLATFORM', platform)
  const { getRelease } = await import('./releases')
  return getRelease('release-4-0')
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('the 4.0 notes on each build', () => {
  it('tell the Android app about the app, the WebView page and the Pass', async () => {
    const four = await notesFor('android')
    expect(four?.title).toBe('The garden on Android')
    expect(four?.sections.map((section) => section.title)).toEqual(['Inside the garden', 'The garden lock', 'In the Android app', 'Garden Pass'])
    const text = four?.sections.flatMap((section) => section.items).join(' ') ?? ''
    expect(text).toMatch(/Android System WebView/)
    expect(text).toMatch(/on hold or paused in Google Play/)
    expect(text).toContain('seven days')
  })

  it('tell the web garden only what changed there', async () => {
    const four = await notesFor('web')
    expect(four?.title).toBe('A new look for the garden')
    expect(four?.sections.map((section) => section.title)).toEqual(['Inside the garden', 'The garden lock'])
    expect(four?.sections[0].items.join(' ')).toContain('Sunlit Meadow')
    expect(four?.sections.flatMap((section) => section.items).join(' ')).not.toMatch(/Google Play|WebView/)
  })
})
