'use client'

import { useState } from 'react'
import { type Language } from '@/lib/schemas'
import { FileEditorCard } from './components/FileEditorCard'
import { AnalysisResults } from './components/AnalysisResults'
import { ErrorBanner } from './components/ErrorBanner'
import { type FileEntry, type AnalysisResponse, emptyFile } from './components/types'

// Maps a filename extension to a supported language (auto if unknown).
function detectLangFromFilename(name: string): Language {
  const ext = name.split('.').pop()?.toLowerCase()
  const map: Record<string, Language> = {
    ts: 'typescript', tsx: 'typescript',
    js: 'javascript', jsx: 'javascript', mjs: 'javascript',
    py: 'python',
    rs: 'rust',
    go: 'go',
    java: 'java',
    cs: 'csharp',
    cpp: 'cpp', cc: 'cpp', cxx: 'cpp',
    c: 'c', h: 'c',
    php: 'php',
    rb: 'ruby',
    swift: 'swift',
    kt: 'kotlin',
    sql: 'sql',
    sh: 'shell', bash: 'shell', zsh: 'shell',
    html: 'html', htm: 'html',
    css: 'css',
  }
  return map[ext ?? ''] ?? 'auto'
}

export default function Home() {
  const [files, setFiles] = useState<FileEntry[]>([emptyFile()])
  const [result, setResult] = useState<AnalysisResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ----- File management

  function addFile() {
    setFiles((prev) => [...prev, emptyFile()])
  }

  function removeFile(id: string) {
    setFiles((prev) => prev.filter((f) => f.id !== id))
  }

  function updateFile(id: string, patch: Partial<Omit<FileEntry, 'id'>>) {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)))
  }

  function handleFileUpload(id: string, file: File) {
    const reader = new FileReader()
    reader.onload = (e) => {
      const code = e.target?.result as string
      const lang = detectLangFromFilename(file.name)
      updateFile(id, { code, name: file.name, language: lang })
    }
    reader.readAsText(file)
  }

  // ----- Submit

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const nonEmpty = files.filter((f) => f.code.trim())
    if (!nonEmpty.length) return

    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          files: nonEmpty.map((f) => ({
            name: f.name || 'unnamed',
            code: f.code,
            language: f.language,
          })),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Analysis failed')
      } else {
        setResult(data as AnalysisResponse)
      }
    } catch {
      setError('Network error — please try again')
    } finally {
      setLoading(false)
    }
  }

  // ----- Render

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Code Analyzer</h1>
          <p className="text-slate-400">AI-powered analysis for bugs, security, performance & more</p>
        </div>

        {/* Input section */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {files.map((file, idx) => (
            <FileEditorCard
              key={file.id}
              file={file}
              idx={idx}
              canRemove={files.length > 1}
              onUpdate={updateFile}
              onRemove={removeFile}
              onUpload={handleFileUpload}
            />
          ))}

          {/* Add file + submit */}
          <div className="flex gap-3">
            {files.length < 10 && (
              <button
                type="button"
                onClick={addFile}
                className="px-4 py-2.5 rounded-xl border border-white/20 text-slate-400 hover:text-white hover:border-white/40 text-sm transition-colors"
              >
                + Add file
              </button>
            )}
            <button
              type="submit"
              disabled={loading || !files.some((f) => f.code.trim())}
              className="flex-1 py-2.5 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900 disabled:cursor-not-allowed text-white font-semibold transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Analyzing…
                </>
              ) : (
                'Analyze Code'
              )}
            </button>
          </div>
        </form>

        {/* Error */}
        <ErrorBanner error={error} />

        {/* Results */}
        {result && <AnalysisResults result={result} />}
      </div>
    </main>
  )
}
