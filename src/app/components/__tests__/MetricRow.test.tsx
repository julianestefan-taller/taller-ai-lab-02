// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { MetricRow } from '../MetricRow'

describe('MetricRow', () => {
  it('renders the label and value', () => {
    render(<MetricRow label="Complexity" value="high" />)
    expect(screen.getByText('Complexity')).toBeInTheDocument()
    expect(screen.getByText('high')).toBeInTheDocument()
  })

  it('applies a known badge class for a recognized value', () => {
    render(<MetricRow label="Complexity" value="high" />)
    expect(screen.getByText('high')).toHaveClass('bg-red-900/40')
  })

  it('falls back to a neutral badge for an unrecognized value', () => {
    render(<MetricRow label="Custom" value="weird" />)
    expect(screen.getByText('weird')).toHaveClass('bg-slate-800')
  })
})
