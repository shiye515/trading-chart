import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { NormalizedComparisonSeries } from '../comparison.js'
import {
  ComparisonLegend,
  type ComparisonLegendHandle,
} from './ComparisonLegend.js'

afterEach(cleanup)

const line = (
  symbol: string,
  values: readonly number[],
): NormalizedComparisonSeries => ({
  symbol,
  title: symbol,
  color: '#123456',
  points: values.map((changePercent, index) => ({
    index,
    time: index * 60_000,
    normalizedPrice: 100 * (1 + changePercent / 100),
    changePercent,
  })),
})

describe('ComparisonLegend', () => {
  it('follows the crosshair and shows the latest value when it leaves', () => {
    const ref = createRef<ComparisonLegendHandle>()
    render(
      <ComparisonLegend
        ref={ref}
        items={[
          {
            symbol: 'COMP',
            title: 'Comparison',
            color: '#123456',
            status: 'ready',
          },
        ]}
        onRemove={() => {}}
      />,
    )

    act(() => ref.current?.update([line('COMP', [0, 10, -5])], 1))
    expect(screen.getByText('+10.00%')).toBeInTheDocument()
    act(() => ref.current?.update([line('COMP', [0, 10, -5])], null))
    expect(screen.getByText('-5.00%')).toBeInTheDocument()
  })

  it('shows loading/unavailable states and dispatches the accessible remove action', () => {
    const onRemove = vi.fn()
    render(
      <ComparisonLegend
        items={[
          {
            symbol: 'WAIT',
            title: 'Waiting',
            color: '#123456',
            status: 'loading',
          },
          {
            symbol: 'BAD',
            title: 'Missing',
            color: '#654321',
            status: 'unavailable',
          },
        ]}
        onRemove={onRemove}
      />,
    )
    expect(screen.getByText('Loading…')).toBeInTheDocument()
    expect(screen.getByText('Unavailable')).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove BAD comparison' }),
    )
    expect(onRemove).toHaveBeenCalledExactlyOnceWith('BAD')
  })
})
