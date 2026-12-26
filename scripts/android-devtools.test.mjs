import assert from 'node:assert/strict'
import test from 'node:test'
import { connectDevTools } from './android-devtools.mjs'

class Socket extends EventTarget {
  sent = []
  closed = false

  send(data) {
    this.sent.push(JSON.parse(data))
  }

  close() {
    this.closed = true
    this.dispatchEvent(new Event('close'))
  }

  message(data) {
    this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(data) }))
  }
}

function open(ws, onEvent, timeoutMs) {
  const connected = connectDevTools(ws, onEvent, timeoutMs)
  ws.dispatchEvent(new Event('open'))
  return connected
}

test('events stay visible and each command gets its own reply', async () => {
  const ws = new Socket()
  const events = []
  const send = await open(ws, (event) => events.push(event))
  const runtime = send('Runtime.enable')
  const network = send('Network.enable')
  const event = { method: 'Runtime.exceptionThrown' }
  ws.message(event)
  ws.message({ id: ws.sent[1].id, result: {} })
  ws.message({ id: ws.sent[0].id, error: { message: 'Unavailable' } })
  await assert.rejects(runtime, /Runtime.enable: Unavailable/)
  assert.deepEqual(await network, {})
  assert.deepEqual(events, [event])
})

test('losing the socket before opening rejects the handshake', async () => {
  const ws = new Socket()
  const connected = connectDevTools(ws)
  ws.close()
  await assert.rejects(connected, /Connecting to WebView: DevTools closed/)
})

test('a lost WebView rejects pending and subsequent commands without replay', async () => {
  const ws = new Socket()
  const send = await open(ws)
  const first = send('Runtime.evaluate')
  const second = send('Network.enable')
  ws.close()
  await assert.rejects(first, /Runtime.evaluate: DevTools closed/)
  await assert.rejects(second, /Network.enable: DevTools closed/)
  await assert.rejects(send('Runtime.evaluate'), /DevTools closed/)
  assert.equal(ws.sent.length, 2)
})

test('an error after opening rejects the in-flight command', async () => {
  const ws = new Socket()
  const send = await open(ws)
  const response = send('Runtime.evaluate')
  ws.dispatchEvent(new Event('error'))
  await assert.rejects(response, /Runtime.evaluate: DevTools socket error/)
  assert.equal(ws.closed, true)
})

test('silent connections and missing replies both time out', async () => {
  await assert.rejects(
    connectDevTools(new Socket(), undefined, 10),
    /Connecting to WebView: DevTools timed out/,
  )
  const ws = new Socket()
  const send = await open(ws, undefined, 10)
  await assert.rejects(send('Runtime.enable'), /Runtime.enable: DevTools timed out/)
  assert.equal(ws.closed, true)
})
