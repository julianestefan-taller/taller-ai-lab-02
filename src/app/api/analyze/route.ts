import { NextRequest, NextResponse } from 'next/server'
import { AnalyzeRequestSchema } from '@/lib/schemas'
import { analyzeCode } from '@/lib/analyzer'
import { cacheKey, getFromCache, setInCache } from '@/lib/cache'

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = AnalyzeRequestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const { files } = parsed.data

  const key = cacheKey(files)
  const cached = getFromCache(key)
  if (cached) {
    return NextResponse.json({ ...cached, cached: true })
  }

  try {
    const result = await analyzeCode(files)
    setInCache(key, result)
    return NextResponse.json({ ...result, cached: false }, { status: 200 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Analysis failed'
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
