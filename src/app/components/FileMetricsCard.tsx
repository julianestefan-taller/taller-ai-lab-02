import type { FileAnalysis } from '@/lib/schemas'
import { MetricRow } from './MetricRow'

export function FileMetricsCard({ file }: { file: FileAnalysis }) {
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
