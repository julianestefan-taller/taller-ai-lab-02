import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

// Mock analyzer (also prevents transitive import of gemini.ts which
// throws at module load time when GEMINI_API_KEY is absent in tests).
vi.mock('@/lib/analyzer', () => ({
  analyzeCode: vi.fn(),
}))

vi.mock('@/lib/cache', () => ({
  cacheKey: vi.fn(() => 'test-hash'),
  getFromCache: vi.fn(() => null),
  setInCache: vi.fn(),
}))

import { POST } from '../route'
import { analyzeCode } from '@/lib/analyzer'
import { getFromCache, setInCache } from '@/lib/cache'

const mockAnalyzeCode = vi.mocked(analyzeCode)
const mockGetFromCache = vi.mocked(getFromCache)
const mockSetInCache = vi.mocked(setInCache)

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const validFile = { name: 'main.ts', code: 'const x = 1', language: 'typescript' }

const mockResult = {
  overallSummary: 'A simple file.',
  files: [{
    name: 'main.ts',
    detectedLanguage: 'TypeScript',
    summary: 'Declares x.',
    metrics: {
      complexity: 'low' as const,
      readability: 'high' as const,
      maintainability: 'high' as const,
      testCoverageEstimate: 'none' as const,
      linesOfCode: 1,
    },
  }],
  issues: [],
  suggestions: [],
  crossFileInsights: [],
}

function makeRequest(body: unknown): NextRequest {
  return new NextRequest('http://localhost/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('POST /api/analyze', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetFromCache.mockReturnValue(null) // default: cache miss
  })

  // --- Input validation ---

  it('returns 400 for a non-JSON body', async () => {
    const req = new NextRequest('http://localhost/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'not json',
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toMatch(/invalid json/i)
  })

  it('returns 400 when files array is empty', async () => {
    const res = await POST(makeRequest({ files: [] }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toMatch(/validation/i)
  })

  it('returns 400 when files field is missing', async () => {
    const res = await POST(makeRequest({}))
    expect(res.status).toBe(400)
  })

  it('returns 400 when a file has empty code', async () => {
    const res = await POST(makeRequest({ files: [{ name: 'a.ts', code: '' }] }))
    expect(res.status).toBe(400)
  })

  it('returns 400 when files array has more than 10 items', async () => {
    const files = Array.from({ length: 11 }, (_, i) => ({ ...validFile, name: `f${i}.ts` }))
    const res = await POST(makeRequest({ files }))
    expect(res.status).toBe(400)
  })

  // --- Cache hit ---

  it('returns cached result without calling analyzeCode', async () => {
    mockGetFromCache.mockReturnValue(mockResult)
    const res = await POST(makeRequest({ files: [validFile] }))
    expect(res.status).toBe(200)
    expect(mockAnalyzeCode).not.toHaveBeenCalled()
    const body = await res.json()
    expect(body.cached).toBe(true)
    expect(body.overallSummary).toBe(mockResult.overallSummary)
  })

  // --- Cache miss ---

  it('calls analyzeCode on a cache miss', async () => {
    mockAnalyzeCode.mockResolvedValueOnce(mockResult)
    await POST(makeRequest({ files: [validFile] }))
    expect(mockAnalyzeCode).toHaveBeenCalledTimes(1)
  })

  it('passes the validated files to analyzeCode', async () => {
    mockAnalyzeCode.mockResolvedValueOnce(mockResult)
    await POST(makeRequest({ files: [validFile] }))
    const [[files]] = mockAnalyzeCode.mock.calls
    expect(files[0].name).toBe('main.ts')
    expect(files[0].language).toBe('typescript')
  })

  it('returns 200 with cached: false on a fresh analysis', async () => {
    mockAnalyzeCode.mockResolvedValueOnce(mockResult)
    const res = await POST(makeRequest({ files: [validFile] }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.cached).toBe(false)
  })

  it('stores the result in cache after a fresh analysis', async () => {
    mockAnalyzeCode.mockResolvedValueOnce(mockResult)
    await POST(makeRequest({ files: [validFile] }))
    expect(mockSetInCache).toHaveBeenCalledWith('test-hash', mockResult)
  })

  it('returns the analysis result body on success', async () => {
    mockAnalyzeCode.mockResolvedValueOnce(mockResult)
    const res = await POST(makeRequest({ files: [validFile] }))
    const body = await res.json()
    expect(body.overallSummary).toBe(mockResult.overallSummary)
    expect(body.files).toHaveLength(1)
  })

  // --- Error from LLM ---

  it('returns 502 when analyzeCode throws', async () => {
    mockAnalyzeCode.mockRejectedValueOnce(new Error('LLM timeout'))
    const res = await POST(makeRequest({ files: [validFile] }))
    expect(res.status).toBe(502)
    const body = await res.json()
    expect(body.error).toBe('LLM timeout')
  })

  it('does not call setInCache when analyzeCode throws', async () => {
    mockAnalyzeCode.mockRejectedValueOnce(new Error('fail'))
    await POST(makeRequest({ files: [validFile] }))
    expect(mockSetInCache).not.toHaveBeenCalled()
  })
})
