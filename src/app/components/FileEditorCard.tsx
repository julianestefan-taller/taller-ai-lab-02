import { SUPPORTED_LANGUAGES, type Language } from '@/lib/schemas'
import type { FileEntry } from './types'

export function FileEditorCard({
  file,
  idx,
  canRemove,
  onUpdate,
  onRemove,
  onUpload,
}: {
  file: FileEntry
  idx: number
  canRemove: boolean
  onUpdate: (id: string, patch: Partial<Omit<FileEntry, 'id'>>) => void
  onRemove: (id: string) => void
  onUpload: (id: string, file: File) => void
}) {
  return (
    <div className="rounded-2xl bg-white/5 border border-white/10 overflow-hidden">
      {/* File header bar */}
      <div className="flex items-center gap-2 px-4 py-2 bg-white/5 border-b border-white/10">
        <input
          type="text"
          value={file.name}
          onChange={(e) => onUpdate(file.id, { name: e.target.value })}
          placeholder="filename.ts"
          className="flex-1 bg-transparent text-sm text-slate-300 placeholder-slate-600 focus:outline-none font-mono"
        />
        <select
          value={file.language}
          onChange={(e) => onUpdate(file.id, { language: e.target.value as Language })}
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
              if (f) onUpload(file.id, f)
            }
            inp.click()
          }}
          className="text-slate-500 hover:text-slate-300 transition-colors text-xs px-1"
        >
          ↑ upload
        </button>
        {canRemove && (
          <button
            type="button"
            onClick={() => onRemove(file.id)}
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
        onChange={(e) => onUpdate(file.id, { code: e.target.value })}
        placeholder={`Paste ${idx === 0 ? 'your' : 'another'} code here…`}
        rows={12}
        className="w-full bg-transparent text-sm text-slate-200 placeholder-slate-700 font-mono p-4 focus:outline-none resize-y"
        spellCheck={false}
      />
    </div>
  )
}
