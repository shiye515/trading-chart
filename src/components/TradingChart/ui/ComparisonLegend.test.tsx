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

  it('shows a per-symbol stream warning and preserves the last comparison value', () => {
    const ref = createRef<ComparisonLegendHandle>()
    const onRetry = vi.fn()
    const { rerender } = render(
      <ComparisonLegend
        ref={ref}
        items={[
          {
            symbol: 'COMP',
            title: 'Comparison',
            color: '#123456',
            status: 'ready',
            streamStatus: 'disconnected',
            onRetry,
          },
        ]}
        onRemove={() => {}}
      />,
    )
    act(() => ref.current?.update([line('COMP', [5])], null))
    expect(screen.getByRole('status')).toHaveTextContent(
      'Live updates disconnected',
    )
    expect(screen.getByText('+5.00%')).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('button', { name: 'Retry COMP live updates' }),
    )
    expect(onRetry).toHaveBeenCalledOnce()
    rerender(
      <ComparisonLegend
        ref={ref}
        items={[
          {
            symbol: 'COMP',
            title: 'Comparison',
            color: '#123456',
            status: 'ready',
            streamStatus: 'connected',
            onRetry,
          },
        ]}
        onRemove={() => {}}
      />,
    )
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText('+5.00%')).toBeInTheDocument()
  })

  it('distinguishes comparison connection/history errors and clears them after retry', () => {
    const ref = createRef<ComparisonLegendHandle>()
    const onRetryConnection = vi.fn()
    const onRetryHistory = vi.fn()
    const { rerender } = render(
      <ComparisonLegend
        ref={ref}
        items={[
          {
            symbol: 'CONN',
            title: 'Connection failure',
            color: '#123456',
            status: 'unavailable',
            connectionError: 'Could not connect to chart data.',
            onRetryConnection,
          },
          {
            symbol: 'HIST',
            title: 'History failure',
            color: '#654321',
            status: 'ready',
            historyError: 'Could not load chart history.',
            onRetryHistory,
          },
        ]}
        onRemove={() => {}}
      />,
    )
    act(() => ref.current?.update([line('HIST', [3])], null))
    expect(
      screen.getByText('Could not connect to chart data.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Could not load chart history.'),
    ).toBeInTheDocument()
    expect(screen.getByText('+3.00%')).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('button', { name: 'Retry CONN connection' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Retry HIST history' }))
    expect(onRetryConnection).toHaveBeenCalledOnce()
    expect(onRetryHistory).toHaveBeenCalledOnce()

    rerender(
      <ComparisonLegend
        ref={ref}
        items={[
          {
            symbol: 'CONN',
            title: 'Connection failure',
            color: '#123456',
            status: 'ready',
          },
          {
            symbol: 'HIST',
            title: 'History failure',
            color: '#654321',
            status: 'ready',
          },
        ]}
        onRemove={() => {}}
      />,
    )
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText('+3.00%')).toBeInTheDocument()
  })
})
