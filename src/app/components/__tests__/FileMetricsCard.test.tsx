// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { FileMetricsCard } from '../FileMetricsCard'
import type { FileAnalysis } from '@/lib/schemas'

const FILE: FileAnalysis = {
  name: 'app.ts',
  detectedLanguage: 'typescript',
  summary: 'Entry point that wires routes.',
  metrics: {
    complexity: 'medium',
    readability: 'high',
    maintainability: 'low',
    testCoverageEstimate: 'none',
    linesOfCode: 120,
  },
}

describe('FileMetricsCard', () => {
  it('renders the file name, language, and summary', () => {
    render(<FileMetricsCard file={FILE} />)
    expect(screen.getByText('app.ts')).toBeInTheDocument()
    expect(screen.getByText('typescript')).toBeInTheDocument()
    expect(screen.getByText('Entry point that wires routes.')).toBeInTheDocument()
  })

  it('renders all metric rows and lines of code', () => {
    render(<FileMetricsCard file={FILE} />)
    expect(screen.getByText('Complexity')).toBeInTheDocument()
    expect(screen.getByText('Readability')).toBeInTheDocument()
    expect(screen.getByText('Maintainability')).toBeInTheDocument()
    expect(screen.getByText('Test coverage')).toBeInTheDocument()
    expect(screen.getByText('120')).toBeInTheDocument()
  })
})
