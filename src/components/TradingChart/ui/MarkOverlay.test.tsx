import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Bar, ChartMark, TimescaleMark } from '../index.js'
import { computeGeometry, positionMarks, prepareScene } from '../renderer.js'
import { createViewportBounds } from '../renderer.js'
import { fitLastBars } from '../model.js'
import { lightTheme, themeVariables } from '../theme.js'
import { MarkOverlay, type MarkOverlayHandle } from './MarkOverlay.js'

afterEach(cleanup)

const minute = 60_000
const bars: Bar[] = Array.from({ length: 4 }, (_, index) => ({
  time: Date.UTC(2026, 11, 15) + index * 5 * minute,
  open: 10 + index,
  high: 12 + index,
  low: 9 + index,
  close: 11 + index,
  volume: 10,
}))

const chartMark = (id: string, time: number): ChartMark => ({
  id,
  time,
  label: 'E',
  color: '#f0a000',
  text: ['Quarterly earnings'],
})

const timescaleMark = (id: string, time: number): TimescaleMark => ({
  id,
  time,
  label: 'D',
  color: '#2962ff',
  shape: 'diamond',
  tooltip: ['Cash dividend'],
})

function sceneFor(count = 4, withTimescaleMarks = true) {
  const geometry = computeGeometry(
    800,
    600,
    'right',
    0,
    withTimescaleMarks ? 1 : 0,
  )
  const viewport = fitLastBars(
    count,
    createViewportBounds(geometry.plotWidth, bars.length),
  )
  return prepareScene({
    bars,
    viewport,
    geometry,
    theme: lightTheme,
  })!
}

describe('mark position layout', () => {
  it('keeps bar markers visible, clipped to bars, and stacked in response order', () => {
    const scene = sceneFor()
    const sameBar = Array.from({ length: 12 }, (_, index) =>
      chartMark(`event-${index}`, bars[1]!.time),
    )
    const positions = positionMarks(
      scene,
      [...sameBar, chartMark('unmatched', bars[1]!.time + 1)],
      [],
    )
    const barPositions = positions.filter(
      (position) => position.kind === 'chart',
    )
    expect(barPositions).toHaveLength(10)
    expect(barPositions.map((position) => position.key)).toEqual(
      Array.from({ length: 10 }, (_, index) => `chart:event-${index}`),
    )
    expect(
      barPositions.every((position) => position.left >= scene.geometry.plotX),
    ).toBe(true)
    expect(barPositions.every((position) => position.top >= 0)).toBe(true)
    expect(
      new Set(barPositions.map((position) => position.top)).size,
    ).toBeGreaterThan(1)

    const narrowScene = { ...scene, first: 2, last: 3 }
    const hidden = positionMarks(
      narrowScene,
      [chartMark('off-view', bars[0]!.time)],
      [],
    )
    expect(hidden).toEqual([])
  })

  it('reserves a time-scale row only while time-scale marks are present', () => {
    const withoutMarks = computeGeometry(800, 600)
    const withMarks = computeGeometry(800, 600, 'right', 0, 1)
    const afterRemovingMarks = computeGeometry(800, 600)
    expect(withoutMarks.timescaleMarksY).toBeNull()
    expect(withoutMarks.timeAxisY).toBe(600 - 28)
    expect(withMarks.timescaleMarksY).toBe(withoutMarks.plotTotalHeight - 20)
    expect(withMarks.timeAxisY).toBe(withoutMarks.timeAxisY)
    expect(withMarks.plotTotalHeight).toBe(withoutMarks.plotTotalHeight - 20)
    expect(afterRemovingMarks).toEqual(withoutMarks)
  })

  it('maps and orders time-scale marks into the separate row', () => {
    const scene = sceneFor()
    const rowY = scene.geometry.timescaleMarksY
    expect(rowY).not.toBeNull()
    const positions = positionMarks(
      scene,
      [],
      [
        timescaleMark('later', bars[2]!.time),
        timescaleMark('earlier', bars[1]!.time),
      ],
    )
    expect(positions.map((position) => position.key)).toEqual([
      'timescale:earlier',
      'timescale:later',
    ])
    expect(positions.every((position) => position.kind === 'timescale')).toBe(
      true,
    )
    expect(positions.every((position) => position.top === rowY! + 1)).toBe(true)
  })
})

describe('MarkOverlay', () => {
  it('positions accessible chart and time-scale buttons and reports activation', () => {
    const ref = createRef<MarkOverlayHandle>()
    const onActivate = vi.fn()
    const scene = sceneFor()
    render(
      <MarkOverlay
        ref={ref}
        chartMarks={[chartMark('earnings', bars[1]!.time)]}
        timescaleMarks={[timescaleMark('dividend', bars[2]!.time)]}
        displayTimeZone="UTC"
        interactive
        variables={themeVariables(lightTheme)}
        onActivate={onActivate}
      />,
    )
    act(() => ref.current?.update(scene))
    const earnings = screen.getByRole('button', { name: /E event at/ })
    const dividend = screen.getByRole('button', { name: /D event at/ })
    expect(earnings.style.visibility).toBe('visible')
    expect(dividend).toHaveAttribute('data-shape', 'diamond')
    fireEvent.click(earnings)
    expect(onActivate).toHaveBeenCalledOnce()
  })

  it('pins details and restores marker focus after Escape or outside activation', async () => {
    const ref = createRef<MarkOverlayHandle>()
    const scene = sceneFor()
    render(
      <MarkOverlay
        ref={ref}
        chartMarks={[chartMark('earnings', bars[1]!.time)]}
        timescaleMarks={[]}
        displayTimeZone="UTC"
        interactive
        variables={themeVariables(lightTheme)}
      />,
    )
    act(() => ref.current?.update(scene))
    const earnings = screen.getByRole('button', { name: /E event at/ })
    fireEvent.mouseEnter(earnings)
    expect(
      screen.getByRole('tooltip', { name: 'E event details' }),
    ).toHaveTextContent('Quarterly earnings')
    fireEvent.mouseLeave(earnings)
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull())
    fireEvent.focus(earnings)
    expect(
      screen.getByRole('tooltip', { name: 'E event details' }),
    ).toBeInTheDocument()
    fireEvent.blur(earnings)
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull())
    fireEvent.click(earnings)
    expect(
      await screen.findByRole('dialog', { name: 'E event details' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(earnings).toHaveFocus())

    fireEvent.click(earnings)
    expect(
      await screen.findByRole('dialog', { name: 'E event details' }),
    ).toBeInTheDocument()
    fireEvent.pointerDown(document.body)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(earnings).toHaveFocus())
  })
})
