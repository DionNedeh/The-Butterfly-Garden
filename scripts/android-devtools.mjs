// The WebView can disappear while the smoke test awaits a CDP reply. Settle
// every wait, including the handshake, so the caller can save its failure report.
export async function connectDevTools(ws, onEvent, timeoutMs = 30_000) {
  const pending = new Map()
  let nextId = 1
  let disconnected

  function disconnect(reason) {
    if (disconnected) return
    disconnected = reason
    for (const { method, reject, timer } of pending.values()) {
      clearTimeout(timer)
      reject(new Error(`${method}: ${reason}`))
    }
    pending.clear()
    ws.close()
  }

  function waitFor(id, method) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => disconnect('DevTools timed out'), timeoutMs)
      pending.set(id, { method, resolve, reject, timer })
    })
  }

  function reply({ id, result, error }) {
    const request = pending.get(id)
    if (!request) return
    clearTimeout(request.timer)
    pending.delete(id)
    if (error) request.reject(new Error(`${request.method}: ${error.message}`))
    else request.resolve(result)
  }

  ws.addEventListener('open', () => reply({ id: 0 }), { once: true })
  ws.addEventListener('close', ({ code }) => disconnect(`DevTools closed (code ${code})`))
  ws.addEventListener('error', (event) =>
    disconnect(event.message || 'DevTools socket error'),
  )
  ws.addEventListener('message', ({ data }) => {
    if (disconnected) return
    try {
      const message = JSON.parse(data)
      if (message.id !== undefined) reply(message)
      else onEvent(message)
    } catch (error) {
      disconnect(`Invalid DevTools message: ${error.message}`)
    }
  })

  // Command IDs start at 1. Reserve 0 for the connection itself.
  await waitFor(0, 'Connecting to WebView')
  return async (method, params = {}) => {
    if (disconnected) throw new Error(`${method}: ${disconnected}`)
    const id = nextId++
    const response = waitFor(id, method)
    try {
      ws.send(JSON.stringify({ id, method, params }))
    } catch (error) {
      disconnect(error.message)
    }
    return response
  }
}
