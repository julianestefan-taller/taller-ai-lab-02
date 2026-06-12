// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { FileEditorCard } from '../FileEditorCard'
import type { FileEntry } from '../types'

const FILE: FileEntry = { id: 'f1', name: 'main.ts', code: 'const x = 1', language: 'typescript' }

function renderCard(overrides: Partial<Parameters<typeof FileEditorCard>[0]> = {}) {
  const props = {
    file: FILE,
    idx: 0,
    canRemove: true,
    onUpdate: vi.fn(),
    onRemove: vi.fn(),
    onUpload: vi.fn(),
    ...overrides,
  }
  render(<FileEditorCard {...props} />)
  return props
}

describe('FileEditorCard', () => {
  it('renders the filename and code', () => {
    renderCard()
    expect(screen.getByDisplayValue('main.ts')).toBeInTheDocument()
    expect(screen.getByDisplayValue('const x = 1')).toBeInTheDocument()
  })

  it('calls onUpdate when the filename changes', async () => {
    const user = userEvent.setup()
    const props = renderCard()
    await user.type(screen.getByDisplayValue('main.ts'), 'x')
    expect(props.onUpdate).toHaveBeenCalledWith('f1', { name: expect.any(String) })
  })

  it('shows a remove button when canRemove is true and fires onRemove', async () => {
    const user = userEvent.setup()
    const props = renderCard({ canRemove: true })
    await user.click(screen.getByTitle('Remove file'))
    expect(props.onRemove).toHaveBeenCalledWith('f1')
  })

  it('hides the remove button when canRemove is false', () => {
    renderCard({ canRemove: false })
    expect(screen.queryByTitle('Remove file')).not.toBeInTheDocument()
  })
})
