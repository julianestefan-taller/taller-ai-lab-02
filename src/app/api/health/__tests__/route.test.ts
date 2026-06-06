import { describe, it, expect } from 'vitest'
import { GET } from '../route'

describe('GET /api/health', () => {
  it('returns 200', async () => {
    const response = await GET()
    expect(response.status).toBe(200)
  })

  it('returns status: ok', async () => {
    const response = await GET()
    const body = await response.json()
    expect(body.status).toBe('ok')
  })

  it('includes a valid ISO timestamp', async () => {
    const before = Date.now()
    const response = await GET()
    const after = Date.now()
    const body = await response.json()
    const ts = new Date(body.timestamp).getTime()
    expect(ts).toBeGreaterThanOrEqual(before)
    expect(ts).toBeLessThanOrEqual(after)
  })
})
