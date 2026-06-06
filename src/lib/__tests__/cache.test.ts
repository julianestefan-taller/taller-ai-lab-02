import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { cacheKey, getFromCache, setInCache } from '../cache'
import type { AnalysisResult, FileInput } from '../schemas'

const baseFile: FileInput = { name: 'app.ts', code: 'const x = 1', language: 'typescript' }

const mockResult: AnalysisResult = {
  overallSummary: 'A simple file.',
  files: [{
    name: 'app.ts',
    detectedLanguage: 'TypeScript',
    summary: 'Declares a constant.',
    metrics: {
      complexity: 'low',
      readability: 'high',
      maintainability: 'high',
      testCoverageEstimate: 'none',
      linesOfCode: 1,
    },
  }],
  issues: [],
  suggestions: [],
  crossFileInsights: [],
}

// ---------------------------------------------------------------------------
// cacheKey
// ---------------------------------------------------------------------------

describe('cacheKey', () => {
  it('returns the same hash for identical inputs', () => {
    const a = cacheKey([baseFile])
    const b = cacheKey([baseFile])
    expect(a).toBe(b)
  })

  it('returns different hashes for different code', () => {
    const a = cacheKey([baseFile])
    const b = cacheKey([{ ...baseFile, code: 'const y = 2' }])
    expect(a).not.toBe(b)
  })

  it('returns different hashes for different filenames', () => {
    const a = cacheKey([baseFile])
    const b = cacheKey([{ ...baseFile, name: 'other.ts' }])
    expect(a).not.toBe(b)
  })

  it('returns different hashes for different languages', () => {
    const a = cacheKey([{ ...baseFile, language: 'typescript' }])
    const b = cacheKey([{ ...baseFile, language: 'javascript' }])
    expect(a).not.toBe(b)
  })

  it('returns different hashes when file order differs', () => {
    const file1: FileInput = { name: 'a.ts', code: 'const a = 1', language: 'typescript' }
    const file2: FileInput = { name: 'b.ts', code: 'const b = 2', language: 'typescript' }
    const a = cacheKey([file1, file2])
    const b = cacheKey([file2, file1])
    expect(a).not.toBe(b)
  })

  it('returns a 64-char hex string (SHA-256)', () => {
    expect(cacheKey([baseFile])).toMatch(/^[0-9a-f]{64}$/)
  })
})

// ---------------------------------------------------------------------------
// getFromCache / setInCache
// ---------------------------------------------------------------------------

describe('getFromCache / setInCache', () => {
  // Use a unique key per test to avoid cross-test state pollution
  let key: string

  beforeEach(() => {
    key = cacheKey([{ ...baseFile, code: `unique-${Math.random()}` }])
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns null for a key that has never been set', () => {
    expect(getFromCache(key)).toBeNull()
  })

  it('returns the stored result immediately after setting', () => {
    setInCache(key, mockResult)
    expect(getFromCache(key)).toEqual(mockResult)
  })

  it('returns the result when accessed well within the TTL', () => {
    setInCache(key, mockResult)
    vi.advanceTimersByTime(30 * 60 * 1000) // 30 min
    expect(getFromCache(key)).toEqual(mockResult)
  })

  it('returns null after the 1-hour TTL has elapsed', () => {
    setInCache(key, mockResult)
    vi.advanceTimersByTime(60 * 60 * 1000 + 1) // just past 1 hour
    expect(getFromCache(key)).toBeNull()
  })

  it('removes the expired entry from the internal map on access', () => {
    setInCache(key, mockResult)
    vi.advanceTimersByTime(60 * 60 * 1000 + 1)
    getFromCache(key) // triggers deletion
    // Second access still returns null (not re-stored somehow)
    expect(getFromCache(key)).toBeNull()
  })
})
