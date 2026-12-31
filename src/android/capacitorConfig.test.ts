import config from '../../capacitor.config'
import page from './webview-update.html?raw'

describe('capacitor.config', () => {
  it('refuses a WebView older than the bundle targets', () => {
    // Vite's default build target, "baseline widely available": Chrome 111.
    expect(config.android?.minWebViewVersion).toBe(111)
  })

  it('shows the update page in place of a garden that cannot run', () => {
    expect(config.server?.errorPath).toBe('webview-update.html')
    // Never a remote address: the app is served from inside the APK.
    expect(config.server?.url).toBeUndefined()
  })
})

describe('webview-update.html', () => {
  it('runs no script and loads nothing, so any WebView can show it', () => {
    expect(page).not.toMatch(/<script\b/i)
    expect(page).not.toMatch(/\b(src|href)=/i)
    expect(page).toContain("default-src 'none'")
  })

  it('tells the gardener what to update', () => {
    expect(page).toContain('Android System WebView')
    expect(page).toContain('Google Play')
  })
})
