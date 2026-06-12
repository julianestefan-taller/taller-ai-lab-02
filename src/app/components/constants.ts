import type { Issue } from '@/lib/schemas'

export const SEVERITY_STYLES: Record<Issue['severity'], string> = {
  critical: 'bg-red-900/40 border-red-500/60 text-red-300',
  high: 'bg-orange-900/40 border-orange-500/60 text-orange-300',
  medium: 'bg-yellow-900/40 border-yellow-500/60 text-yellow-300',
  low: 'bg-blue-900/40 border-blue-500/60 text-blue-300',
  info: 'bg-slate-800/60 border-slate-600/60 text-slate-400',
}

export const SEVERITY_DOT: Record<Issue['severity'], string> = {
  critical: 'bg-red-500',
  high: 'bg-orange-500',
  medium: 'bg-yellow-500',
  low: 'bg-blue-500',
  info: 'bg-slate-500',
}

export const METRIC_BADGE: Record<string, string> = {
  high: 'bg-red-900/40 text-red-300',
  medium: 'bg-yellow-900/40 text-yellow-300',
  low: 'bg-green-900/40 text-green-300',
  none: 'bg-red-900/40 text-red-300',
}
