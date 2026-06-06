'use client'

import { useState, useRef } from 'react'
import type { AnalysisResult, Issue, FileAnalysis } from '@/lib/schemas'
import { SUPPORTED_LANGUAGES, type Language } from '@/lib/schemas'

// ---- Types ------------------------------------------------------------------

interface FileEntry {
  id: string
  name: string
  code: string
  language: Language
}

interface AnalysisResponse extends AnalysisResult {
  cached: boolean
}

// ---- Helpers ----------------------------------------------------------------

function uid() {
  return Math.random().toString(36).slice(2)
}

const SEVERITY_STYLES: Record<Issue['severity'], string> = {
  critical: 'bg-red-900/40 border-red-500/60 text-red-300',
  high: 'bg-orange-900/40 border-orange-500/60 text-orange-300',
  medium: 'bg-yellow-900/40 border-yellow-500/60 text-yellow-300',
  low: 'bg-blue-900/40 border-blue-500/60 text-blue-300',
  info: 'bg-slate-800/60 border-slate-600/60 text-slate-400',
}

const SEVERITY_DOT: Record<Issue['severity'], string> = {
  critical: 'bg-red-500',
  high: 'bg-orange-500',
  medium: 'bg-yellow-500',
  low: 'bg-blue-500',
  info: 'bg-slate-500',
}

const METRIC_BADGE: Record<string, string> = {
  high: 'bg-red-900/40 text-red-300',
  medium: 'bg-yellow-900/40 text-yellow-300',
  low: 'bg-green-900/40 text-green-300',
  none: 'bg-red-900/40 text-red-300',
}

function emptyFile(): FileEntry {
  return { id: uid(), name: 'main.ts', code: '', language: 'auto' }
}

// ---- Sub-components ---------------------------------------------------------

function IssueCard({ issue }: { issue: Issue }) {
  const [open, setOpen] = useState(false)
  return (
    <div
      className={`rounded-lg border p-3 cursor-pointer select-none ${SEVERITY_STYLES[issue.severity]}`}
      onClick={() => setOpen((v) => !v)}
    >
      <div className="flex items-start gap-2">
        <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${SEVERITY_DOT[issue.severity]}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-medium text-sm">{issue.title}</span>
            <div className="flex gap-1.5 text-xs opacity-70">
              <span className="uppercase">{issue.severity}</span>
              <span>·</span>
              <span>{issue.category}</span>
              {issue.line && (
                <>
                  <span>·</span>
                  <span>L{issue.line}</span>
                </>
              )}
              <span>·</span>
              <span className="truncate max-w-[120px]">{issue.file}</span>
            </div>
          </div>
          {open && (
            <div className="mt-2 space-y-2 text-sm">
              <p className="opacity-80">{issue.description}</p>
              <div className="rounded bg-black/20 p-2 text-xs font-mono whitespace-pre-wrap">
                {issue.suggestion}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-slate-400">{label}</span>
      <span className={`rounded px-2 py-0.5 text-xs font-medium ${METRIC_BADGE[value] ?? 'bg-slate-800 text-slate-300'}`}>
        {value}
      </span>
    </div>
  )
}

function FileMetricsCard({ file }: { file: FileAnalysis }) {
  return (
    <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-medium text-sm text-white truncate">{file.name}</span>
        <span className="text-xs text-slate-500 shrink-0 ml-2">{file.detectedLanguage}</span>
      </div>
      <p className="text-xs text-slate-400">{file.summary}</p>
      <div className="border-t border-white/10 pt-2 space-y-1">
        <MetricRow label="Complexity" value={file.metrics.complexity} />
        <MetricRow label="Readability" value={file.metrics.readability} />
        <MetricRow label="Maintainability" value={file.metrics.maintainability} />
        <MetricRow label="Test coverage" value={file.metrics.testCoverageEstimate} />
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-400">Lines of code</span>
          <span className="text-slate-300 text-xs">{file.metrics.linesOfCode}</span>
        </div>
      </div>
    </div>
  )
}

// ---- Main page --------------------------------------------------------------

export default function Home() {
  const [files, setFiles] = useState<FileEntry[]>([emptyFile()])
  const [result, setResult] = useState<AnalysisResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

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

  // ----- Derived

  const issueCounts = result
    ? ((['critical', 'high', 'medium', 'low', 'info'] as const).map((s) => ({
        severity: s,
        count: result.issues.filter((i) => i.severity === s).length,
      })).filter((x) => x.count > 0))
    : []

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
            <div key={file.id} className="rounded-2xl bg-white/5 border border-white/10 overflow-hidden">
              {/* File header bar */}
              <div className="flex items-center gap-2 px-4 py-2 bg-white/5 border-b border-white/10">
                <input
                  type="text"
                  value={file.name}
                  onChange={(e) => updateFile(file.id, { name: e.target.value })}
                  placeholder="filename.ts"
                  className="flex-1 bg-transparent text-sm text-slate-300 placeholder-slate-600 focus:outline-none font-mono"
                />
                <select
                  value={file.language}
                  onChange={(e) => updateFile(file.id, { language: e.target.value as Language })}
                  className="bg-slate-800 border border-white/10 text-slate-300 text-xs rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l} value={l}>{l === 'auto' ? 'Auto-detect' : l}</option>
                  ))}
                </select>
                {/* Upload button */}
                <button
                  type="button"
                  title="Upload file"
                  onClick={() => {
                    const inp = document.createElement('input')
                    inp.type = 'file'
                    inp.accept = '.ts,.tsx,.js,.jsx,.py,.rs,.go,.java,.cs,.cpp,.c,.php,.rb,.swift,.kt,.sql,.sh,.html,.css,.txt'
                    inp.onchange = (ev) => {
                      const f = (ev.target as HTMLInputElement).files?.[0]
                      if (f) handleFileUpload(file.id, f)
                    }
                    inp.click()
                  }}
                  className="text-slate-500 hover:text-slate-300 transition-colors text-xs px-1"
                >
                  ↑ upload
                </button>
                {files.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeFile(file.id)}
                    className="text-slate-600 hover:text-red-400 transition-colors text-lg leading-none"
                    title="Remove file"
                  >
                    ×
                  </button>
                )}
              </div>

              {/* Code textarea */}
              <textarea
                value={file.code}
                onChange={(e) => updateFile(file.id, { code: e.target.value })}
                placeholder={`Paste ${idx === 0 ? 'your' : 'another'} code here…`}
                rows={12}
                className="w-full bg-transparent text-sm text-slate-200 placeholder-slate-700 font-mono p-4 focus:outline-none resize-y"
                spellCheck={false}
              />
            </div>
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

        {/* Hidden ref for file input (kept for consistency) */}
        <input ref={fileInputRef} type="file" className="hidden" />

        {/* Error */}
        {error && (
          <div className="mt-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            {error}
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="mt-8 space-y-6">

            {/* Overall summary + cache badge */}
            <div className="rounded-2xl bg-white/5 border border-white/10 p-5">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-lg font-semibold text-white">Overview</h2>
                {result.cached && (
                  <span className="text-xs bg-indigo-900/60 text-indigo-300 border border-indigo-700/40 rounded px-2 py-0.5">
                    cached
                  </span>
                )}
              </div>
              <p className="text-slate-300 text-sm leading-relaxed">{result.overallSummary}</p>

              {/* Issue severity summary bar */}
              {issueCounts.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {issueCounts.map(({ severity, count }) => (
                    <span
                      key={severity}
                      className={`text-xs rounded-full px-3 py-1 border font-medium ${SEVERITY_STYLES[severity]}`}
                    >
                      {count} {severity}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Per-file metrics */}
            <div>
              <h2 className="text-base font-semibold text-white mb-3">File Metrics</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {result.files.map((f) => (
                  <FileMetricsCard key={f.name} file={f} />
                ))}
              </div>
            </div>

            {/* Issues list */}
            {result.issues.length > 0 && (
              <div>
                <h2 className="text-base font-semibold text-white mb-3">
                  Issues
                  <span className="ml-2 text-sm text-slate-500 font-normal">
                    (click to expand)
                  </span>
                </h2>
                <div className="space-y-2">
                  {result.issues.map((issue, i) => (
                    <IssueCard key={i} issue={issue} />
                  ))}
                </div>
              </div>
            )}

            {/* General suggestions */}
            {result.suggestions.length > 0 && (
              <div className="rounded-2xl bg-white/5 border border-white/10 p-5">
                <h2 className="text-base font-semibold text-white mb-3">General Suggestions</h2>
                <ul className="space-y-2">
                  {result.suggestions.map((s, i) => (
                    <li key={i} className="flex gap-2 text-sm text-slate-300">
                      <span className="text-indigo-400 shrink-0">→</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Cross-file insights (only shown for multi-file) */}
            {result.crossFileInsights && result.crossFileInsights.length > 0 && (
              <div className="rounded-2xl bg-indigo-900/20 border border-indigo-500/20 p-5">
                <h2 className="text-base font-semibold text-white mb-3">Cross-file Insights</h2>
                <ul className="space-y-2">
                  {result.crossFileInsights.map((s, i) => (
                    <li key={i} className="flex gap-2 text-sm text-indigo-200">
                      <span className="text-indigo-400 shrink-0">⊕</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

          </div>
        )}
      </div>
    </main>
  )
}
