// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IssueCard } from '../IssueCard'
import type { Issue } from '@/lib/schemas'

const ISSUE: Issue = {
  severity: 'high',
  category: 'security',
  file: 'auth.ts',
  line: 42,
  title: 'Hardcoded secret',
  description: 'A secret is hardcoded in the source.',
  suggestion: 'Move it to an environment variable.',
}

describe('IssueCard', () => {
  it('renders the title and metadata collapsed by default', () => {
    render(<IssueCard issue={ISSUE} />)
    expect(screen.getByText('Hardcoded secret')).toBeInTheDocument()
    expect(screen.getByText('security')).toBeInTheDocument()
    expect(screen.getByText('L42')).toBeInTheDocument()
    expect(screen.queryByText('A secret is hardcoded in the source.')).not.toBeInTheDocument()
  })

  it('expands to show description and suggestion on click', async () => {
    const user = userEvent.setup()
    render(<IssueCard issue={ISSUE} />)
    await user.click(screen.getByText('Hardcoded secret'))
    expect(screen.getByText('A secret is hardcoded in the source.')).toBeInTheDocument()
    expect(screen.getByText('Move it to an environment variable.')).toBeInTheDocument()
  })

  it('omits the line label when line is null', () => {
    render(<IssueCard issue={{ ...ISSUE, line: null }} />)
    expect(screen.queryByText(/^L\d+/)).not.toBeInTheDocument()
  })
})
