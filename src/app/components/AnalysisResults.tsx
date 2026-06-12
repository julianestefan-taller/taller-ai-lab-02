import type { Issue } from '@/lib/schemas'
import type { AnalysisResponse } from './types'
import { SEVERITY_STYLES } from './constants'
import { FileMetricsCard } from './FileMetricsCard'
import { IssueCard } from './IssueCard'

const SEVERITIES: Issue['severity'][] = ['critical', 'high', 'medium', 'low', 'info']

export function AnalysisResults({ result }: { result: AnalysisResponse }) {
  const issueCounts = SEVERITIES.map((s) => ({
    severity: s,
    count: result.issues.filter((i) => i.severity === s).length,
  })).filter((x) => x.count > 0)

  return (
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
  )
}
