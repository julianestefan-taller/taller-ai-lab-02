import { createHash } from 'crypto'
import type { AnalysisResult, FileInput } from './schemas'

interface CacheEntry {
  result: AnalysisResult
  expiresAt: number
}

const TTL_MS = 60 * 60 * 1000 // 1 hour

// Module-level map survives across requests in the same Node.js process.
// On Vercel serverless each cold start gets a fresh map — that's acceptable.
const cache = new Map<string, CacheEntry>()

export function cacheKey(files: FileInput[]): string {
  const payload = files
    .map((f) => `${f.name}:${f.language}:${f.code}`)
    .join('\n---\n')
  return createHash('sha256').update(payload).digest('hex')
}

export function getFromCache(key: string): AnalysisResult | null {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    cache.delete(key)
    return null
  }
  return entry.result
}

export function setInCache(key: string, result: AnalysisResult): void {
  cache.set(key, { result, expiresAt: Date.now() + TTL_MS })
}
