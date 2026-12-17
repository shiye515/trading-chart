import { describe, expect, it } from 'vitest'
import {
  createDefaultFibonacciLevels,
  MAX_FIBONACCI_LEVELS,
} from './drawings/fibonacci.js'
import type { DrawingObject } from './drawings/types.js'
import type { IndicatorConfig } from './indicators/types.js'
import {
  LayoutStateError,
  parseLayoutState,
  serializeLayoutState,
} from './layoutState.js'
import type { LayoutStateInput } from './layoutState.js'
import type { PriceScaleState } from './scale.js'

const priceScale: PriceScaleState = {
  mode: 'log',
  side: 'left',
  inverted: true,
  manualRange: { min: 10, max: 50 },
}

const indicators: IndicatorConfig[] = [
  {
    instanceId: 'sma-1',
    definitionId: 'sma',
    inputs: { length: 14 },
  },
]

const drawings: DrawingObject[] = [
  {
    id: 'ray-1',
    type: 'ray',
    anchors: [
      { time: 1_000, price: 12.5 },
      { time: 2_000, price: 20.25 },
    ],
    style: { color: '#2962ff', lineWidth: 2 },
    locked: true,
    hidden: false,
  },
  {
    id: 'fib-1',
    type: 'fibonacciRetracement',
    anchors: [
      { time: 2_000, price: 20.25 },
      { time: 3_000, price: 14.5 },
    ],
    style: { color: '#2962ff', lineWidth: 2 },
    fibLevels: [
      {
        coefficient: 0.236,
        visible: false,
        label: 'support',
        color: '#ff0000',
      },
    ],
    locked: false,
    hidden: false,
  },
]

const textDrawing: DrawingObject = {
  id: 'text-1',
  type: 'text',
  anchors: [{ time: 4_000, price: 22.5 }],
  style: { color: '#ffab00', lineWidth: 1 },
  text: 'Watch\nresistance',
  locked: false,
  hidden: false,
}

const priceRangeDrawing: DrawingObject = {
  id: 'price-range-1',
  type: 'priceRange',
  anchors: [
    { time: 6_000, price: 95 },
    { time: 18_000, price: 112.5 },
  ],
  style: { color: '#2962ff', lineWidth: 1.5 },
  locked: false,
  hidden: false,
}

const iconMarkerDrawings: DrawingObject[] = [
  'starMarker',
  'flagMarker',
  'circleMarker',
  'arrowMarker',
].map((type, index) => ({
  id: `${type}-1`,
  type: type as DrawingObject['type'],
  anchors: [{ time: (index + 1) * 5_000, price: 22 + index }],
  style: { color: '#2962ff', lineWidth: 1.5 },
  locked: false,
  hidden: false,
}))

const layout: LayoutStateInput = {
  symbol: 'DEMO',
  interval: '5m',
  chartStyle: 'candles',
  theme: 'dark',
  priceScale,
  displayTimeZone: 'America/New_York',
  sessionMode: 'extended',
  showOHLC: true,
  showChange: false,
  showVolume: true,
  indicators,
  drawings,
  comparisonSymbols: ['COMP', 'ALT'],
}

describe('layoutState', () => {
  it('round-trips versioned chart settings, indicators and drawings', () => {
    const encoded = serializeLayoutState(layout)
    const decoded = parseLayoutState(encoded)
    expect(decoded).toEqual({ schemaVersion: 1, ...layout })
    expect(decoded).not.toBe(layout)
    expect(decoded.indicators).not.toBe(indicators)
    expect(decoded.drawings).not.toBe(drawings)
  })

  it('round-trips single-anchor text annotations with literal newlines', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({ ...layout, drawings: [...drawings, textDrawing] }),
    )
    expect(decoded.drawings.at(-1)).toEqual(textDrawing)
  })

  it('round-trips all single-anchor icon marker types', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, ...iconMarkerDrawings],
      }),
    )
    expect(decoded.drawings.slice(-4)).toEqual(iconMarkerDrawings)
  })

  it('round-trips a two-anchor Price range drawing', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, priceRangeDrawing],
      }),
    )
    expect(decoded.drawings.at(-1)).toEqual(priceRangeDrawing)
  })

  it('fills default levels when a saved Fib object has no level settings', () => {
    const fibWithoutLevels = {
      ...drawings[1]!,
      fibLevels: undefined,
    }
    const encoded = JSON.stringify({
      schemaVersion: 1,
      ...layout,
      drawings: [fibWithoutLevels],
    })

    expect(parseLayoutState(encoded).drawings[0]?.fibLevels).toEqual(
      createDefaultFibonacciLevels(),
    )
  })

  it('loads legacy layouts without comparison symbols as an empty list', () => {
    const legacy = { schemaVersion: 1, ...layout } as Record<string, unknown>
    delete legacy.comparisonSymbols

    expect(parseLayoutState(JSON.stringify(legacy)).comparisonSymbols).toEqual(
      [],
    )
  })

  it('rejects duplicate comparison symbol keys', () => {
    expect(() =>
      serializeLayoutState({ ...layout, comparisonSymbols: ['COMP', 'COMP'] }),
    ).toThrow('invalid comparison symbol list')
  })

  it('rejects invalid Fib level values and more than 24 levels', () => {
    const fib = drawings[1]!
    const invalidLevel = {
      ...fib,
      fibLevels: [
        {
          coefficient: Number.NaN,
          visible: true,
          label: '',
          color: null,
        },
      ],
    }
    expect(() =>
      serializeLayoutState({ ...layout, drawings: [invalidLevel] }),
    ).toThrow('invalid Fibonacci level')

    const tooManyLevels = {
      ...fib,
      fibLevels: Array.from({ length: MAX_FIBONACCI_LEVELS + 1 }, () => ({
        coefficient: 0.5,
        visible: true,
        label: '',
        color: null,
      })),
    }
    expect(() =>
      serializeLayoutState({ ...layout, drawings: [tooManyLevels] }),
    ).toThrow('invalid Fibonacci level list')
  })

  it('does not serialize market bars, datafeeds or the current visible range', () => {
    const withEphemeralState = Object.assign({}, layout, {
      bars: [{ time: 1, open: 1, high: 1, low: 1, close: 1, volume: 1 }],
      datafeed: { getBars() {} },
      visibleRange: { from: 1, to: 2 },
      crosshair: { x: 4, y: 8 },
    }) as LayoutStateInput
    const payload = JSON.parse(
      serializeLayoutState(withEphemeralState),
    ) as Record<string, unknown>
    expect(payload).not.toHaveProperty('bars')
    expect(payload).not.toHaveProperty('datafeed')
    expect(payload).not.toHaveProperty('visibleRange')
    expect(payload).not.toHaveProperty('crosshair')
  })

  it('rejects corrupt JSON, unsupported versions and malformed nested state', () => {
    expect(() => parseLayoutState('{invalid')).toThrow(LayoutStateError)
    expect(() =>
      parseLayoutState(JSON.stringify({ ...layout, schemaVersion: 2 })),
    ).toThrow('unsupported version')

    const invalidDrawing = {
      ...layout,
      schemaVersion: 1,
      drawings: [{ ...drawings[0], anchors: [] }],
    }
    expect(() => parseLayoutState(JSON.stringify(invalidDrawing))).toThrow(
      'wrong number of drawing anchors',
    )

    expect(() =>
      serializeLayoutState({
        ...layout,
        drawings: [{ ...textDrawing, text: '  ' }],
      }),
    ).toThrow('invalid text annotation content')
    expect(() =>
      serializeLayoutState({
        ...layout,
        drawings: [
          {
            ...textDrawing,
            anchors: [...textDrawing.anchors, { time: 5_000, price: 23 }],
          },
        ],
      }),
    ).toThrow('wrong number of drawing anchors')
    expect(() =>
      serializeLayoutState({
        ...layout,
        drawings: [
          {
            ...iconMarkerDrawings[0]!,
            anchors: [
              ...iconMarkerDrawings[0]!.anchors,
              { time: 10_000, price: 26 },
            ],
          },
        ],
      }),
    ).toThrow('wrong number of drawing anchors')
    expect(() =>
      serializeLayoutState({
        ...layout,
        drawings: [
          { ...priceRangeDrawing, anchors: [priceRangeDrawing.anchors[0]!] },
        ],
      }),
    ).toThrow('wrong number of drawing anchors')
  })

  it('rejects invalid data before serializing it', () => {
    const invalid = {
      ...layout,
      priceScale: { ...priceScale, manualRange: { min: 10, max: 10 } },
    } as LayoutStateInput
    expect(() => serializeLayoutState(invalid)).toThrow(LayoutStateError)
  })
})
