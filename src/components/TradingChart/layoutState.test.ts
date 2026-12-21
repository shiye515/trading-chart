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

const datePriceRangeDrawing: DrawingObject = {
  id: 'date-price-range-1',
  type: 'datePriceRange',
  anchors: [
    { time: 8_000, price: 111 },
    { time: 28_000, price: 96 },
  ],
  style: { color: '#2962ff', lineWidth: 1.5 },
  locked: false,
  hidden: false,
}

const anchoredVwapDrawing: DrawingObject = {
  id: 'anchored-vwap-1',
  type: 'anchoredVwap',
  anchors: [{ time: 8_000, price: 105 }],
  style: { color: '#2962ff', lineWidth: 1.5 },
  locked: false,
  hidden: false,
}

const ellipseDrawing: DrawingObject = {
  id: 'ellipse-1',
  type: 'ellipse',
  anchors: [
    { time: 20_000, price: 93 },
    { time: 46_000, price: 108 },
  ],
  style: { color: '#2962ff', lineWidth: 1.5 },
  locked: false,
  hidden: false,
}

const verticalLineDrawing: DrawingObject = {
  id: 'vertical-line-1',
  type: 'verticalLine',
  anchors: [{ time: 34_000, price: 107.5 }],
  style: { color: '#2962ff', lineWidth: 1.5 },
  locked: false,
  hidden: false,
}

const horizontalRayDrawing: DrawingObject = {
  id: 'horizontal-ray-1',
  type: 'horizontalRay',
  anchors: [{ time: 34_000, price: 107.5 }],
  style: { color: '#2962ff', lineWidth: 1.5 },
  locked: false,
  hidden: false,
}

const crossLineDrawing: DrawingObject = {
  id: 'cross-line-1',
  type: 'crossLine',
  anchors: [{ time: 40_000, price: 105.25 }],
  style: { color: '#2962ff', lineWidth: 1.5 },
  locked: false,
  hidden: false,
}

const extendedLineDrawing: DrawingObject = {
  id: 'extended-line-1',
  type: 'extendedLine',
  anchors: [
    { time: 45_000, price: 98 },
    { time: 150_000, price: 115 },
  ],
  style: { color: '#2962ff', lineWidth: 1.5 },
  locked: false,
  hidden: false,
}

const parallelChannelDrawing: DrawingObject = {
  id: 'parallel-channel-1',
  type: 'parallelChannel',
  anchors: [
    { time: 30_000, price: 100 },
    { time: 90_000, price: 110 },
    { time: 60_000, price: 115 },
  ],
  style: { color: '#2962ff', lineWidth: 1.5 },
  locked: false,
  hidden: false,
}

const pitchforkDrawing: DrawingObject = {
  id: 'pitchfork-1',
  type: 'pitchfork',
  anchors: [
    { time: 30_000, price: 100 },
    { time: 90_000, price: 110 },
    { time: 60_000, price: 115 },
  ],
  style: { color: '#2962ff', lineWidth: 1.5 },
  locked: false,
  hidden: false,
}

const trianglePatternDrawing: DrawingObject = {
  id: 'triangle-pattern-1',
  type: 'trianglePattern',
  anchors: [
    { time: 30_000, price: 100 },
    { time: 90_000, price: 110 },
    { time: 60_000, price: 115 },
  ],
  style: { color: '#2962ff', lineWidth: 1.5 },
  locked: false,
  hidden: false,
}

const headAndShouldersDrawing: DrawingObject = {
  id: 'head-and-shoulders-1',
  type: 'headAndShouldersPattern',
  anchors: [
    { time: 20_000, price: 110 },
    { time: 40_000, price: 100 },
    { time: 60_000, price: 125 },
    { time: 80_000, price: 102 },
    { time: 100_000, price: 112 },
  ],
  style: { color: '#2962ff', lineWidth: 1.5 },
  locked: false,
  hidden: false,
}

const doubleTopBottomDrawing: DrawingObject = {
  id: 'double-top-bottom-1',
  type: 'doubleTopBottomPattern',
  anchors: [
    { time: 20_000, price: 110 },
    { time: 40_000, price: 100 },
    { time: 60_000, price: 108 },
  ],
  style: { color: '#2962ff', lineWidth: 1.5 },
  locked: false,
  hidden: false,
}

const elliottImpulseWaveDrawing: DrawingObject = {
  id: 'elliott-impulse-wave-1',
  type: 'elliottImpulseWave',
  anchors: [
    { time: 10_000, price: 100 },
    { time: 20_000, price: 120 },
    { time: 30_000, price: 110 },
    { time: 40_000, price: 130 },
    { time: 50_000, price: 118 },
    { time: 60_000, price: 140 },
  ],
  style: { color: '#2962ff', lineWidth: 1.5 },
  locked: false,
  hidden: false,
}

const elliottCorrectionWaveDrawing: DrawingObject = {
  id: 'elliott-correction-wave-1',
  type: 'elliottCorrectionWave',
  anchors: [
    { time: 10_000, price: 100 },
    { time: 20_000, price: 120 },
    { time: 30_000, price: 110 },
    { time: 40_000, price: 130 },
  ],
  style: { color: '#2962ff', lineWidth: 1.5 },
  locked: false,
  hidden: false,
}

const fibonacciExtensionDrawing: DrawingObject = {
  id: 'fibonacci-extension-1',
  type: 'fibonacciExtension',
  anchors: [
    { time: 30_000, price: 100 },
    { time: 90_000, price: 120 },
    { time: 120_000, price: 110 },
  ],
  style: { color: '#2962ff', lineWidth: 1.5 },
  locked: false,
  hidden: false,
}

const positionDrawings: DrawingObject[] = ['longPosition', 'shortPosition'].map(
  (type, index) => ({
    id: `${type}-1`,
    type: type as DrawingObject['type'],
    anchors: [
      { time: 12_000 + index * 20_000, price: 100 },
      { time: 24_000 + index * 20_000, price: index === 0 ? 95 : 105 },
    ],
    style: { color: '#2962ff', lineWidth: 1.5 },
    locked: false,
    hidden: false,
  }),
)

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
  showVolumeOverlay: true,
  showHorizontalGrid: true,
  showVerticalGrid: true,
  showLastPriceLine: true,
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

  it('keeps price-pane volume visibility independent and defaults legacy layouts to shown', () => {
    const hidden = parseLayoutState(
      serializeLayoutState({
        ...layout,
        showVolume: true,
        showVolumeOverlay: false,
      }),
    )
    expect(hidden.showVolume).toBe(true)
    expect(hidden.showVolumeOverlay).toBe(false)

    const legacy = { schemaVersion: 1, ...layout } as Record<string, unknown>
    delete legacy.showVolumeOverlay
    expect(parseLayoutState(JSON.stringify(legacy)).showVolumeOverlay).toBe(
      true,
    )
  })

  it('round-trips grid directions independently and defaults legacy grid fields to visible', () => {
    const layoutWithHiddenHorizontal = serializeLayoutState({
      ...layout,
      showHorizontalGrid: false,
      showVerticalGrid: true,
    })
    expect(parseLayoutState(layoutWithHiddenHorizontal)).toMatchObject({
      showHorizontalGrid: false,
      showVerticalGrid: true,
    })
    const legacy = { schemaVersion: 1, ...layout } as Record<string, unknown>
    delete legacy.showHorizontalGrid
    delete legacy.showVerticalGrid
    expect(parseLayoutState(JSON.stringify(legacy))).toMatchObject({
      showHorizontalGrid: true,
      showVerticalGrid: true,
    })
  })

  it('round-trips a hidden latest-price guide and defaults legacy layouts to shown', () => {
    const hidden = parseLayoutState(
      serializeLayoutState({ ...layout, showLastPriceLine: false }),
    )
    expect(hidden.showLastPriceLine).toBe(false)
    const legacy = { schemaVersion: 1, ...layout } as Record<string, unknown>
    delete legacy.showLastPriceLine
    expect(parseLayoutState(JSON.stringify(legacy)).showLastPriceLine).toBe(
      true,
    )
  })

  it('round-trips indicator pane height ratios', () => {
    const ratios = [0.12, 0.18]
    expect(
      parseLayoutState(
        serializeLayoutState({ ...layout, indicatorPaneHeightRatios: ratios }),
      ).indicatorPaneHeightRatios,
    ).toEqual(ratios)
  })

  it('round-trips the Line Break chart style', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({ ...layout, chartStyle: 'lineBreak' }),
    )
    expect(decoded.chartStyle).toBe('lineBreak')
  })

  it('round-trips the Renko chart style', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({ ...layout, chartStyle: 'renko' }),
    )
    expect(decoded.chartStyle).toBe('renko')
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

  it('round-trips two-anchor Date and Price Range drawings', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, datePriceRangeDrawing],
      }),
    )
    expect(decoded.drawings.at(-1)).toEqual(datePriceRangeDrawing)
  })

  it('round-trips a one-anchor Anchored VWAP drawing', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, anchoredVwapDrawing],
      }),
    )
    expect(decoded.drawings.at(-1)).toEqual(anchoredVwapDrawing)
  })

  it('round-trips Long and Short Position drawings with two anchors', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, ...positionDrawings],
      }),
    )
    expect(decoded.drawings.slice(-2)).toEqual(positionDrawings)
  })

  it('round-trips two-anchor ellipses', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, ellipseDrawing],
      }),
    )
    expect(decoded.drawings.at(-1)).toEqual(ellipseDrawing)
  })

  it('round-trips single-anchor Vertical lines', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, verticalLineDrawing],
      }),
    )
    expect(decoded.drawings.at(-1)).toEqual(verticalLineDrawing)
  })

  it('round-trips single-anchor Horizontal Rays', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, horizontalRayDrawing],
      }),
    )
    expect(decoded.drawings.at(-1)).toEqual(horizontalRayDrawing)
  })

  it('round-trips single-anchor Cross lines', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, crossLineDrawing],
      }),
    )
    expect(decoded.drawings.at(-1)).toEqual(crossLineDrawing)
  })

  it('round-trips two-anchor Extended lines', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, extendedLineDrawing],
      }),
    )
    expect(decoded.drawings.at(-1)).toEqual(extendedLineDrawing)
  })

  it('round-trips three-anchor Parallel Channels', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, parallelChannelDrawing],
      }),
    )
    expect(decoded.drawings.at(-1)).toEqual(parallelChannelDrawing)
  })

  it("round-trips three-anchor Andrews' Pitchforks", () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, pitchforkDrawing],
      }),
    )
    expect(decoded.drawings.at(-1)).toEqual(pitchforkDrawing)
  })

  it('round-trips three-anchor Triangle patterns', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, trianglePatternDrawing],
      }),
    )
    expect(decoded.drawings.at(-1)).toEqual(trianglePatternDrawing)
  })

  it('round-trips five-anchor Head and Shoulders patterns', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, headAndShouldersDrawing],
      }),
    )
    expect(decoded.drawings.at(-1)).toEqual(headAndShouldersDrawing)
  })

  it('round-trips three-anchor Double Top/Bottom patterns', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, doubleTopBottomDrawing],
      }),
    )
    expect(decoded.drawings.at(-1)).toEqual(doubleTopBottomDrawing)
  })

  it('round-trips six-anchor Elliott Impulse Waves', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, elliottImpulseWaveDrawing],
      }),
    )
    expect(decoded.drawings.at(-1)).toEqual(elliottImpulseWaveDrawing)
  })

  it('round-trips four-anchor Elliott Correction Waves', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, elliottCorrectionWaveDrawing],
      }),
    )
    expect(decoded.drawings.at(-1)).toEqual(elliottCorrectionWaveDrawing)
  })

  it('preserves an edited Double Top/Bottom object without a valid classification', () => {
    const invalidDrawing: DrawingObject = {
      ...doubleTopBottomDrawing,
      anchors: [
        { time: 20_000, price: 110 },
        { time: 40_000, price: 100 },
        { time: 60_000, price: 90 },
      ],
    }
    const encoded = JSON.stringify({
      schemaVersion: 1,
      ...layout,
      drawings: [invalidDrawing],
    })
    expect(parseLayoutState(encoded).drawings[0]).toEqual(invalidDrawing)
  })

  it('round-trips three-anchor Fibonacci Extensions', () => {
    const decoded = parseLayoutState(
      serializeLayoutState({
        ...layout,
        drawings: [...drawings, fibonacciExtensionDrawing],
      }),
    )
    expect(decoded.drawings.at(-1)).toEqual(fibonacciExtensionDrawing)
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

  it('loads legacy layouts without indicator pane ratios', () => {
    const legacy = { schemaVersion: 1, ...layout } as Record<string, unknown>
    expect(
      parseLayoutState(JSON.stringify(legacy)).indicatorPaneHeightRatios,
    ).toBeUndefined()
  })

  it('rejects invalid indicator pane height ratios', () => {
    expect(() =>
      serializeLayoutState({
        ...layout,
        indicatorPaneHeightRatios: [0, Number.NaN],
      }),
    ).toThrow('indicator pane height ratios')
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
    expect(() =>
      serializeLayoutState({
        ...layout,
        drawings: [
          {
            ...positionDrawings[0]!,
            anchors: [positionDrawings[0]!.anchors[0]!],
          },
        ],
      }),
    ).toThrow('wrong number of drawing anchors')
    expect(() =>
      serializeLayoutState({
        ...layout,
        drawings: [
          { ...ellipseDrawing, anchors: [ellipseDrawing.anchors[0]!] },
        ],
      }),
    ).toThrow('wrong number of drawing anchors')
    expect(() =>
      serializeLayoutState({
        ...layout,
        drawings: [
          {
            ...verticalLineDrawing,
            anchors: [
              verticalLineDrawing.anchors[0]!,
              { time: 45_000, price: 110 },
            ],
          },
        ],
      }),
    ).toThrow('wrong number of drawing anchors')
    expect(() =>
      serializeLayoutState({
        ...layout,
        drawings: [
          {
            ...crossLineDrawing,
            anchors: [
              crossLineDrawing.anchors[0]!,
              { time: 50_000, price: 110 },
            ],
          },
        ],
      }),
    ).toThrow('wrong number of drawing anchors')
    expect(() =>
      serializeLayoutState({
        ...layout,
        drawings: [
          {
            ...extendedLineDrawing,
            anchors: [extendedLineDrawing.anchors[0]!],
          },
        ],
      }),
    ).toThrow('wrong number of drawing anchors')
    expect(() =>
      serializeLayoutState({
        ...layout,
        drawings: [
          {
            ...parallelChannelDrawing,
            anchors: parallelChannelDrawing.anchors.slice(0, 2),
          },
        ],
      }),
    ).toThrow('wrong number of drawing anchors')
    expect(() =>
      serializeLayoutState({
        ...layout,
        drawings: [
          {
            ...datePriceRangeDrawing,
            anchors: [datePriceRangeDrawing.anchors[0]!],
          },
        ],
      }),
    ).toThrow('wrong number of drawing anchors')
    expect(() =>
      serializeLayoutState({
        ...layout,
        drawings: [
          {
            ...fibonacciExtensionDrawing,
            anchors: fibonacciExtensionDrawing.anchors.slice(0, 2),
          },
        ],
      }),
    ).toThrow('wrong number of drawing anchors')
    expect(() =>
      serializeLayoutState({
        ...layout,
        drawings: [
          {
            ...anchoredVwapDrawing,
            anchors: [
              ...anchoredVwapDrawing.anchors,
              { time: 9_000, price: 106 },
            ],
          },
        ],
      }),
    ).toThrow('wrong number of drawing anchors')
    expect(() =>
      serializeLayoutState({
        ...layout,
        drawings: [
          {
            ...horizontalRayDrawing,
            anchors: [
              horizontalRayDrawing.anchors[0]!,
              { time: 40_000, price: 108 },
            ],
          },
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
