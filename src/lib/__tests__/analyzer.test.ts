import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock gemini BEFORE importing analyzer so the module-level API key check
// never runs against a missing env var.
vi.mock('../gemini', () => ({
  generateJson: vi.fn(),
}))

import { analyzeCode } from '../analyzer'
import { generateJson } from '../gemini'
import type { FileInput } from '../schemas'

const mockGenerateJson = vi.mocked(generateJson)

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const singleFile: FileInput = {
  name: 'utils.py',
  code: 'def hello(): pass',
  language: 'python',
}

const validLLMResponse = JSON.stringify({
  overallSummary: 'A simple Python utility file.',
  files: [{
    name: 'utils.py',
    detectedLanguage: 'Python 3',
    summary: 'Defines a no-op hello function.',
    metrics: {
      complexity: 'low',
      readability: 'high',
      maintainability: 'high',
      testCoverageEstimate: 'none',
      linesOfCode: 1,
    },
  }],
  issues: [],
  suggestions: ['Add a docstring to hello().'],
  crossFileInsights: [],
})

// ---------------------------------------------------------------------------
// analyzeCode
// ---------------------------------------------------------------------------

describe('analyzeCode', () => {
  beforeEach(() => {
    mockGenerateJson.mockReset()
  })

  it('calls generateJson once per analysis', async () => {
    mockGenerateJson.mockResolvedValueOnce(validLLMResponse)
    await analyzeCode([singleFile])
    expect(mockGenerateJson).toHaveBeenCalledTimes(1)
  })

  it('passes the system prompt as the first argument', async () => {
    mockGenerateJson.mockResolvedValueOnce(validLLMResponse)
    await analyzeCode([singleFile])
    const [systemPrompt] = mockGenerateJson.mock.calls[0]
    expect(systemPrompt).toContain('expert code reviewer')
    expect(systemPrompt).toContain('Output schema')
  })

  it('includes the filename in the user message', async () => {
    mockGenerateJson.mockResolvedValueOnce(validLLMResponse)
    await analyzeCode([singleFile])
    const [, userMessage] = mockGenerateJson.mock.calls[0]
    expect(userMessage).toContain('utils.py')
  })

  it('includes the code in the user message', async () => {
    mockGenerateJson.mockResolvedValueOnce(validLLMResponse)
    await analyzeCode([singleFile])
    const [, userMessage] = mockGenerateJson.mock.calls[0]
    expect(userMessage).toContain('def hello(): pass')
  })

  it('includes the language in the user message', async () => {
    mockGenerateJson.mockResolvedValueOnce(validLLMResponse)
    await analyzeCode([singleFile])
    const [, userMessage] = mockGenerateJson.mock.calls[0]
    expect(userMessage).toContain('python')
  })

  it('returns the parsed analysis result on valid LLM response', async () => {
    mockGenerateJson.mockResolvedValueOnce(validLLMResponse)
    const result = await analyzeCode([singleFile])
    expect(result.overallSummary).toBe('A simple Python utility file.')
    expect(result.files).toHaveLength(1)
    expect(result.issues).toHaveLength(0)
    expect(result.suggestions).toEqual(['Add a docstring to hello().'])
  })

  it('includes all files in the user message for multi-file input', async () => {
    const files: FileInput[] = [
      { name: 'a.ts', code: 'const a = 1', language: 'typescript' },
      { name: 'b.ts', code: 'const b = 2', language: 'typescript' },
    ]
    const multiFileResponse = JSON.stringify({
      overallSummary: 'Two TypeScript files.',
      files: [
        { name: 'a.ts', detectedLanguage: 'TypeScript', summary: 'Declares a.', metrics: { complexity: 'low', readability: 'high', maintainability: 'high', testCoverageEstimate: 'none', linesOfCode: 1 } },
        { name: 'b.ts', detectedLanguage: 'TypeScript', summary: 'Declares b.', metrics: { complexity: 'low', readability: 'high', maintainability: 'high', testCoverageEstimate: 'none', linesOfCode: 1 } },
      ],
      issues: [],
      suggestions: [],
      crossFileInsights: ['No coupling detected.'],
    })
    mockGenerateJson.mockResolvedValueOnce(multiFileResponse)
    await analyzeCode(files)
    const [, userMessage] = mockGenerateJson.mock.calls[0]
    expect(userMessage).toContain('a.ts')
    expect(userMessage).toContain('b.ts')
    expect(userMessage).toContain('const a = 1')
    expect(userMessage).toContain('const b = 2')
  })

  it('throws when the LLM returns non-JSON', async () => {
    mockGenerateJson.mockResolvedValueOnce('Here is your analysis: ...')
    await expect(analyzeCode([singleFile])).rejects.toThrow('non-JSON')
  })

  it('throws when the LLM response fails schema validation', async () => {
    mockGenerateJson.mockResolvedValueOnce(JSON.stringify({ overallSummary: 'oops' }))
    await expect(analyzeCode([singleFile])).rejects.toThrow('schema validation')
  })

  it('throws when generateJson rejects', async () => {
    mockGenerateJson.mockRejectedValueOnce(new Error('network timeout'))
    await expect(analyzeCode([singleFile])).rejects.toThrow('network timeout')
  })
})
