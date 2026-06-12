import { METRIC_BADGE } from './constants'

export function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-slate-400">{label}</span>
      <span className={`rounded px-2 py-0.5 text-xs font-medium ${METRIC_BADGE[value] ?? 'bg-slate-800 text-slate-300'}`}>
        {value}
      </span>
    </div>
  )
}
