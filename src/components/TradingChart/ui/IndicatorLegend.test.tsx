import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Bar } from '../model.js'
import { lightTheme, themeVariables } from '../theme.js'
import {
  SMA,
  RSI,
  VOLUME_PROFILE_VISIBLE_RANGE,
} from '../indicators/builtins.js'
import { calculateIndicator } from '../indicators/calculate.js'
import {
  IndicatorLegend,
  IndicatorSettingsDialog,
  type IndicatorLegendHandle,
} from './IndicatorLegend.js'

afterEach(cleanup)
const bars: Bar[] = Array.from({ length: 3 }, (_, i) => ({
  time: i * 60000,
  open: 10 + i,
  high: 12 + i,
  low: 9 + i,
  close: 11 + i,
  volume: 100 + i,
}))
const calc = (definition: typeof SMA | typeof RSI, id: string) =>
  calculateIndicator(
    definition,
    { instanceId: id, definitionId: definition.id, inputs: { period: 1 } },
    bars,
  )!

describe('IndicatorLegend', () => {
  it('keeps Volume Profile controls but hides its empty per-bar value', () => {
    const profile = calculateIndicator(
      VOLUME_PROFILE_VISIBLE_RANGE,
      {
        instanceId: 'profile',
        definitionId: VOLUME_PROFILE_VISIBLE_RANGE.id,
        inputs: { rows: 24, valueAreaPercent: 70 },
      },
      bars,
    )!
    render(
      <IndicatorLegend
        indicators={[profile]}
        barCount={bars.length}
        settingsTriggerRef={createRef<HTMLElement>()}
        onOpenSettings={() => {}}
        onRemove={() => {}}
      />,
    )
    expect(
      screen.getByRole('group', {
        name: 'Volume Profile, Visible Range values',
      }),
    ).toHaveTextContent('VPVR')
    expect(
      screen.getByRole('button', {
        name: 'Settings for Volume Profile, Visible Range',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Remove Volume Profile, Visible Range',
      }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Profile')).toBeNull()
    expect(screen.queryByText('∅')).toBeNull()
  })

  it('shows the latest value, tracks the selected bar and restores the latest value', () => {
    const ref = createRef<IndicatorLegendHandle>()
    const results = [calc(SMA, 'sma')]
    const settingsRef = createRef<HTMLElement>()
    render(
      <IndicatorLegend
        ref={ref}
        indicators={results}
        barCount={bars.length}
        settingsTriggerRef={settingsRef}
        onOpenSettings={() => {}}
        onRemove={() => {}}
      />,
    )
    expect(
      screen.getByRole('group', { name: 'Moving Average values' }),
    ).toHaveTextContent('SMA13.00')
    act(() => ref.current?.update(1))
    expect(
      screen.getByRole('group', { name: 'Moving Average values' }),
    ).toHaveTextContent('SMA12.00')
    act(() => ref.current?.update(2))
    expect(
      screen.getByRole('group', { name: 'Moving Average values' }),
    ).toHaveTextContent('SMA13.00')
  })

  it('marks touch tracking mode so mobile styles can reveal indicator values', () => {
    const { container } = render(
      <IndicatorLegend
        indicators={[calc(SMA, 'sma')]}
        barCount={bars.length}
        settingsTriggerRef={createRef()}
        onOpenSettings={() => {}}
        onRemove={() => {}}
        touchTracking
      />,
    )
    expect(container.querySelector('.tc-indicator-legend')).toHaveAttribute(
      'data-touch-tracking',
      'true',
    )
    expect(container).toHaveTextContent('SMA13.00')
  })

  it('uses placeholders during warm-up and keeps each peer when one is removed', () => {
    const rsi = calculateIndicator(
      RSI,
      { instanceId: 'rsi', definitionId: 'rsi', inputs: { period: 14 } },
      bars,
    )!
    const results = [rsi, calc(SMA, 'sma')]
    const onRemove = vi.fn()
    render(
      <IndicatorLegend
        indicators={results}
        barCount={bars.length}
        settingsTriggerRef={createRef()}
        onOpenSettings={() => {}}
        onRemove={onRemove}
      />,
    )
    expect(
      screen.getByRole('group', { name: 'Relative Strength Index values' }),
    ).toHaveTextContent('RSI∅')
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Moving Average' }),
    )
    expect(onRemove).toHaveBeenCalledExactlyOnceWith('sma')
    expect(
      screen.getByRole('group', { name: 'Relative Strength Index values' }),
    ).toBeInTheDocument()
  })

  it('opens a parameter editor for one instance and reports only its edits', () => {
    const triggerRef = createRef<HTMLElement>()
    const onChange = vi.fn()
    render(
      <IndicatorSettingsDialog
        open
        triggerRef={triggerRef}
        variables={themeVariables(lightTheme)}
        definition={SMA}
        values={{ period: 9 }}
        onClose={() => {}}
        onChange={onChange}
      />,
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '20' },
    })
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ period: 20 })
  })
})
