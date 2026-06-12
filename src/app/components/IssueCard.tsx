import { useState } from 'react'
import type { Issue } from '@/lib/schemas'
import { SEVERITY_STYLES, SEVERITY_DOT } from './constants'

export function IssueCard({ issue }: { issue: Issue }) {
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
