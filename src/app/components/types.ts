import type { AnalysisResult, Language } from '@/lib/schemas'

export interface FileEntry {
  id: string
  name: string
  code: string
  language: Language
}

export interface AnalysisResponse extends AnalysisResult {
  cached: boolean
}

export function uid() {
  return Math.random().toString(36).slice(2)
}

export function emptyFile(): FileEntry {
  return { id: uid(), name: 'main.ts', code: '', language: 'auto' }
}
