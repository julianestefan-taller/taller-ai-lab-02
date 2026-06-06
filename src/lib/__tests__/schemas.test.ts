import { describe, it, expect } from 'vitest'
import { AnalyzeRequestSchema, FileInputSchema } from '../schemas'

// ---------------------------------------------------------------------------
// FileInputSchema
// ---------------------------------------------------------------------------

describe('FileInputSchema', () => {
  it('accepts a valid file with explicit language', () => {
    const result = FileInputSchema.safeParse({
      name: 'app.ts',
      code: 'const x = 1',
      language: 'typescript',
    })
    expect(result.success).toBe(true)
  })

  it('defaults language to auto when omitted', () => {
    const result = FileInputSchema.safeParse({ name: 'app.ts', code: 'const x = 1' })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.language).toBe('auto')
  })

  it('rejects unknown language', () => {
    const result = FileInputSchema.safeParse({
      name: 'app.ts',
      code: 'const x = 1',
      language: 'brainfuck',
    })
    expect(result.success).toBe(false)
  })

  it('rejects empty name', () => {
    const result = FileInputSchema.safeParse({ name: '', code: 'const x = 1' })
    expect(result.success).toBe(false)
  })

  it('rejects empty code', () => {
    const result = FileInputSchema.safeParse({ name: 'app.ts', code: '' })
    expect(result.success).toBe(false)
  })

  it('rejects code exceeding 50 000 chars', () => {
    const result = FileInputSchema.safeParse({ name: 'app.ts', code: 'x'.repeat(50_001) })
    expect(result.success).toBe(false)
  })

  it('accepts code at the 50 000 char limit', () => {
    const result = FileInputSchema.safeParse({ name: 'app.ts', code: 'x'.repeat(50_000) })
    expect(result.success).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// AnalyzeRequestSchema
// ---------------------------------------------------------------------------

const validFile = { name: 'main.py', code: 'print("hello")', language: 'python' as const }

describe('AnalyzeRequestSchema', () => {
  it('accepts a single valid file', () => {
    const result = AnalyzeRequestSchema.safeParse({ files: [validFile] })
    expect(result.success).toBe(true)
  })

  it('accepts up to 10 files', () => {
    const files = Array.from({ length: 10 }, (_, i) => ({ ...validFile, name: `f${i}.py` }))
    const result = AnalyzeRequestSchema.safeParse({ files })
    expect(result.success).toBe(true)
  })

  it('rejects more than 10 files', () => {
    const files = Array.from({ length: 11 }, (_, i) => ({ ...validFile, name: `f${i}.py` }))
    const result = AnalyzeRequestSchema.safeParse({ files })
    expect(result.success).toBe(false)
  })

  it('rejects an empty files array', () => {
    const result = AnalyzeRequestSchema.safeParse({ files: [] })
    expect(result.success).toBe(false)
  })

  it('rejects missing files field', () => {
    const result = AnalyzeRequestSchema.safeParse({})
    expect(result.success).toBe(false)
  })

  it('surfaces nested file validation errors', () => {
    const result = AnalyzeRequestSchema.safeParse({ files: [{ name: '', code: '' }] })
    expect(result.success).toBe(false)
  })

  it('coerces language to auto for files without a language field', () => {
    const result = AnalyzeRequestSchema.safeParse({
      files: [{ name: 'x.js', code: 'var x = 1' }],
    })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.files[0].language).toBe('auto')
  })
})
