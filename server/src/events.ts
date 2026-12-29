import type { RequestHandler, Response } from 'express'

const HEARTBEAT_MS = 25_000
// Ending the stream now and then makes the browser sign in again.
const MAX_STREAM_MS = 60 * 60_000

/** Tells open dashboards that something changed. It sends no data: they ask for it themselves. */
export function createEvents() {
  const listeners = new Set<Response>()

  const publish = () => {
    for (const res of listeners) res.write('data: changed\n\n')
  }

  const stream: RequestHandler = (req, res) => {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    })
    res.write(': connected\n\n')
    listeners.add(res)

    const beat = setInterval(() => res.write(': beat\n\n'), HEARTBEAT_MS)
    const end = setTimeout(() => res.end(), MAX_STREAM_MS)
    req.on('close', () => {
      clearInterval(beat)
      clearTimeout(end)
      listeners.delete(res)
    })
  }

  const publishAfterChange: RequestHandler = (req, res, next) => {
    if (req.method !== 'GET') {
      res.on('finish', () => {
        if (res.statusCode < 300) publish()
      })
    }
    next()
  }

  return { stream, publishAfterChange }
}
