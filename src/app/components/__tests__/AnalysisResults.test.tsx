// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { AnalysisResults } from '../AnalysisResults'
import type { AnalysisResponse } from '../types'

const BASE: AnalysisResponse = {
  cached: false,
  overallSummary: 'Overall the code is fine.',
  files: [
    {
      name: 'app.ts',
      detectedLanguage: 'typescript',
      summary: 'Main file.',
      metrics: { complexity: 'low', readability: 'high', maintainability: 'high', testCoverageEstimate: 'low', linesOfCode: 50 },
    },
  ],
  issues: [
    { severity: 'high', category: 'bug', file: 'helper.ts', line: 3, title: 'Off-by-one', description: 'd', suggestion: 's' },
  ],
  suggestions: ['Add tests'],
  crossFileInsights: ['Shared util duplicated'],
}

describe('AnalysisResults', () => {
  it('renders the overview summary and file metrics', () => {
    render(<AnalysisResults result={BASE} />)
    expect(screen.getByText('Overview')).toBeInTheDocument()
    expect(screen.getByText('Overall the code is fine.')).toBeInTheDocument()
    expect(screen.getByText('File Metrics')).toBeInTheDocument()
    expect(screen.getByText('app.ts')).toBeInTheDocument()
  })

  it('shows a severity summary badge for present issues', () => {
    render(<AnalysisResults result={BASE} />)
    expect(screen.getByText('1 high')).toBeInTheDocument()
  })

  it('shows the cache badge only when cached', () => {
    const { rerender } = render(<AnalysisResults result={BASE} />)
    expect(screen.queryByText('cached')).not.toBeInTheDocument()
    rerender(<AnalysisResults result={{ ...BASE, cached: true }} />)
    expect(screen.getByText('cached')).toBeInTheDocument()
  })

  it('hides Issues / Suggestions / Cross-file sections when empty', () => {
    render(<AnalysisResults result={{ ...BASE, issues: [], suggestions: [], crossFileInsights: [] }} />)
    expect(screen.queryByText('Issues')).not.toBeInTheDocument()
    expect(screen.queryByText('General Suggestions')).not.toBeInTheDocument()
    expect(screen.queryByText('Cross-file Insights')).not.toBeInTheDocument()
  })

  it('renders Suggestions and Cross-file Insights when present', () => {
    render(<AnalysisResults result={BASE} />)
    expect(screen.getByText('General Suggestions')).toBeInTheDocument()
    expect(screen.getByText('Add tests')).toBeInTheDocument()
    expect(screen.getByText('Cross-file Insights')).toBeInTheDocument()
    expect(screen.getByText('Shared util duplicated')).toBeInTheDocument()
  })
})
