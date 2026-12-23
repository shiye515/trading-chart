import type { Bar, ViewportState } from '../model.js'
import { formatValue } from '../format.js'
import type { ChartGeometry } from '../renderer.js'
import { barCentreX, type PriceScale } from '../scale.js'
import { drawingAnchorToPoint } from './coordinates.js'
import {
  calculateFibonacciLevelPrice,
  createDefaultFibonacciLevels,
} from './fibonacci.js'
import {
  layoutTextAnnotation,
  textAnnotationContains,
} from './textAnnotation.js'
import { isIconMarkerType, type DrawingObject } from './types.js'
import { calculatePositionMetrics } from './positionMetrics.js'
import {
  calculateFibonacciExtensionPrice,
  FIBONACCI_EXTENSION_RATIOS,
} from './fibonacciExtension.js'
import { fibonacciFanPathsFor } from './fibonacciFan.js'
import { fibonacciArcsGeometryFor } from './fibonacciArcs.js'
import { fibonacciCirclesGeometryFor } from './fibonacciCircles.js'
import { fibonacciSpiralGeometryFor } from './fibonacciSpiral.js'
import { fibonacciWedgeGeometryFor } from './fibonacciWedge.js'
import { brushPathPointsFor } from './brush.js'
import { arrowLineGeometryFor } from './arrowLine.js'
import { polylineSegmentsFor } from './polyline.js'
import { quadraticCurvePointsFor } from './curve.js'
import { calloutGeometryFor } from './callout.js'
import { priceLabelGeometryFor } from './priceLabel.js'
import { priceNoteTextFor } from './priceNote.js'
import { gannFanPathsFor } from './gannFan.js'
import { gannBoxGeometryFor } from './gannBox.js'
import { fibonacciChannelPathsFor } from './fibonacciChannel.js'
import { fibonacciTimeZoneIndices } from './fibonacciTimeZones.js'
import {
  parallelChannelContains,
  parallelChannelGeometry,
} from './parallelChannel.js'
import { pitchforkGeometry } from './pitchfork.js'
import { extendedLineSegment } from './extendedLine.js'
import { calculateAnchoredVwap } from './anchoredVwap.js'
import { doubleTopBottomGeometry } from './doubleTopBottom.js'
import { elliottCorrectionWaveGeometry } from './elliottCorrectionWave.js'
import { elliottImpulseWaveGeometry } from './elliottImpulseWave.js'

const ICON_MARKER_HIT_RADIUS = 12

export interface DrawingHit {
  objectId: string
  anchorIndex: number | null
}

/** Prefer endpoint handles, then the nearest object body, testing topmost first. */
export function hitTestDrawing(
  x: number,
  y: number,
  objects: readonly DrawingObject[],
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
  tolerance = 8,
  hideAll = false,
  formatPriceLabel?: (price: number) => string,
): DrawingHit | null {
  if (
    hideAll ||
    x < geometry.plotX ||
    x > geometry.plotX + geometry.plotWidth ||
    y < 0 ||
    y > geometry.plotHeight
  )
    return null
  const visible = objects.filter((object) => !object.hidden)
  for (let index = visible.length - 1; index >= 0; index--) {
    const object = visible[index]!
    if (object.type === 'brush' || object.type === 'highlighter') continue
    const points = object.anchors.map((anchor) =>
      drawingAnchorToPoint(anchor, bars, viewport, geometry, scale),
    )
    for (let anchorIndex = 0; anchorIndex < points.length; anchorIndex++) {
      const point = points[anchorIndex]
      if (!point) continue
      const handle =
        object.type === 'horizontalLine'
          ? { x: geometry.plotX + geometry.plotWidth / 2, y: point.y }
          : object.type === 'verticalLine'
            ? { x: point.x, y: geometry.plotHeight / 2 }
            : point
      if (distance(x, y, handle.x, handle.y) <= tolerance)
        return { objectId: object.id, anchorIndex }
    }
  }
  let best: DrawingHit | null = null
  let bestDistance = tolerance
  for (let index = visible.length - 1; index >= 0; index--) {
    const object = visible[index]!
    const points = object.anchors
      .map((anchor) =>
        drawingAnchorToPoint(anchor, bars, viewport, geometry, scale),
      )
      .filter((p): p is Point => p !== null)
    if (
      !points.length &&
      object.type !== 'fibonacciChannel' &&
      object.type !== 'fibonacciArcs' &&
      object.type !== 'fibonacciCircles' &&
      object.type !== 'fibonacciSpiral' &&
      object.type !== 'fibonacciWedge' &&
      object.type !== 'brush' &&
      object.type !== 'highlighter' &&
      object.type !== 'callout' &&
      object.type !== 'gannFan' &&
      object.type !== 'gannBox'
    )
      continue
    if (object.type === 'priceLabel') {
      const anchor = object.anchors[0]
      const point = points[0]
      if (!anchor || !point) continue
      const value = scale.labelValue(anchor.price)
      const labelText =
        formatPriceLabel?.(anchor.price) ??
        `${formatValue(value)}${scale.mode === 'percent' ? '%' : ''}`
      const label = priceLabelGeometryFor(point, labelText, geometry)
      if (
        label &&
        (textAnnotationContains(
          x,
          y,
          { x: label.box.x, y: label.box.y },
          label.textLayout,
        ) ||
          distance(x, y, label.anchor.x, label.anchor.y) <= tolerance ||
          segmentDistance(x, y, label.connector[0], label.connector[1]) <=
            tolerance)
      )
        return { objectId: object.id, anchorIndex: null }
      continue
    }
    if (object.type === 'priceNote') {
      const target = object.anchors[0]
      if (!target) continue
      const price =
        formatPriceLabel?.(target.price) ??
        `${formatValue(scale.labelValue(target.price))}${scale.mode === 'percent' ? '%' : ''}`
      const text = priceNoteTextFor(price, object.text ?? '')
      const priceNote = calloutGeometryFor(
        object.anchors,
        text,
        bars,
        viewport,
        geometry,
        scale,
      )
      if (
        priceNote &&
        (textAnnotationContains(
          x,
          y,
          { x: priceNote.box.x, y: priceNote.box.y },
          priceNote.textLayout,
        ) ||
          segmentDistance(
            x,
            y,
            priceNote.connector[0],
            priceNote.connector[1],
          ) <= tolerance)
      )
        return { objectId: object.id, anchorIndex: null }
      continue
    }
    if (object.type === 'callout') {
      const callout = calloutGeometryFor(
        object.anchors,
        object.text ?? '',
        bars,
        viewport,
        geometry,
        scale,
      )
      if (
        callout &&
        (textAnnotationContains(
          x,
          y,
          { x: callout.box.x, y: callout.box.y },
          callout.textLayout,
        ) ||
          segmentDistance(x, y, callout.connector[0], callout.connector[1]) <=
            tolerance)
      )
        return { objectId: object.id, anchorIndex: null }
      continue
    }
    if (object.type === 'text') {
      if (
        textAnnotationContains(
          x,
          y,
          points[0]!,
          layoutTextAnnotation(object.text ?? ''),
        )
      )
        return { objectId: object.id, anchorIndex: null }
      continue
    }
    if (isIconMarkerType(object.type)) {
      if (distance(x, y, points[0]!.x, points[0]!.y) <= ICON_MARKER_HIT_RADIUS)
        return { objectId: object.id, anchorIndex: null }
      continue
    }
    if (
      object.type === 'priceRange' ||
      object.type === 'datePriceRange' ||
      object.type === 'fixedRangeVolumeProfile'
    ) {
      const first = points[0]!
      const second = points[1]!
      if (
        x >= Math.min(first.x, second.x) - tolerance &&
        x <= Math.max(first.x, second.x) + tolerance &&
        y >= Math.min(first.y, second.y) - tolerance &&
        y <= Math.max(first.y, second.y) + tolerance
      )
        return { objectId: object.id, anchorIndex: null }
      continue
    }
    if (object.type === 'anchoredVwap') {
      const anchor = object.anchors[0]
      if (!anchor) continue
      const curve = calculateAnchoredVwap(bars, anchor.time)
        .map((item) =>
          drawingAnchorToPoint(
            { time: item.time, price: item.value },
            bars,
            viewport,
            geometry,
            scale,
          ),
        )
        .filter((point): point is Point => point !== null)
      const candidate =
        curve.length === 1
          ? distance(x, y, curve[0]!.x, curve[0]!.y)
          : Math.min(
              ...curve
                .slice(1)
                .map((point, segmentIndex) =>
                  segmentDistance(x, y, curve[segmentIndex]!, point),
                ),
            )
      if (candidate <= bestDistance) {
        best = { objectId: object.id, anchorIndex: null }
        bestDistance = candidate
      }
      continue
    }
    if (object.type === 'ellipse') {
      if (ellipseContains(x, y, points[0]!, points[1]!, tolerance))
        return { objectId: object.id, anchorIndex: null }
      continue
    }
    if (object.type === 'parallelChannel') {
      const channel = parallelChannelGeometry(points)
      if (!channel) continue
      const inBand = parallelChannelContains(x, y, channel.band)
      const onLine = [channel.baseline, channel.outer, channel.center].some(
        ([first, second]) => segmentDistance(x, y, first, second) <= tolerance,
      )
      if (inBand || onLine) return { objectId: object.id, anchorIndex: null }
      continue
    }
    if (object.type === 'gannBox') {
      const box = gannBoxGeometryFor(
        object.anchors,
        bars,
        viewport,
        geometry,
        scale,
      )
      if (!box) continue
      const onGrid = [
        ...box.priceLevels.map(({ segment }) => segment),
        ...box.timeLevels.map(({ segment }) => segment),
      ].some(
        ([first, second]) => segmentDistance(x, y, first, second) <= tolerance,
      )
      if (parallelChannelContains(x, y, box.rectangle) || onGrid)
        return { objectId: object.id, anchorIndex: null }
      continue
    }
    if (object.type === 'fibonacciTimeZones') {
      const zones = fibonacciTimeZoneIndices(object.anchors, bars)
      const hit = zones.some((zone) => {
        const zoneX =
          geometry.plotX +
          barCentreX(zone.index, bars.length - 1, viewport, geometry.plotWidth)
        return Number.isFinite(zoneX) && Math.abs(x - zoneX) <= tolerance
      })
      if (hit) return { objectId: object.id, anchorIndex: null }
      continue
    }
    if (object.type === 'fibonacciExtension') {
      const paths = fibonacciExtensionPathsFor(
        object,
        bars,
        viewport,
        geometry,
        scale,
      )
      const candidate = Math.min(
        ...paths.map(([a, b]) => segmentDistance(x, y, a, b)),
      )
      if (candidate <= bestDistance) {
        best = { objectId: object.id, anchorIndex: null }
        bestDistance = candidate
      }
      continue
    }
    if (object.type === 'fibonacciFan') {
      const paths = fibonacciFanPathsFor(
        object.anchors,
        bars,
        viewport,
        geometry,
        scale,
      )
      const candidate = Math.min(
        ...paths.map(({ segment }) =>
          segmentDistance(x, y, segment[0], segment[1]),
        ),
      )
      if (candidate <= bestDistance) {
        best = { objectId: object.id, anchorIndex: null }
        bestDistance = candidate
      }
      continue
    }
    if (object.type === 'fibonacciArcs') {
      const arcs = fibonacciArcsGeometryFor(
        object.anchors,
        bars,
        viewport,
        geometry,
        scale,
      )
      if (!arcs) continue
      const distances = [
        segmentDistance(x, y, arcs.baseline[0], arcs.baseline[1]),
        ...arcs.arcs.flatMap((arc) =>
          arc.points
            .slice(1)
            .map((point, index) =>
              segmentDistance(x, y, arc.points[index]!, point),
            ),
        ),
      ]
      const candidate = Math.min(...distances)
      if (candidate <= bestDistance) {
        best = { objectId: object.id, anchorIndex: null }
        bestDistance = candidate
      }
      continue
    }
    if (object.type === 'fibonacciCircles') {
      const circles = fibonacciCirclesGeometryFor(
        object.anchors,
        bars,
        viewport,
        geometry,
        scale,
      )
      if (!circles) continue
      const distances = [
        segmentDistance(x, y, circles.baseline[0], circles.baseline[1]),
        ...circles.circles.flatMap((circle) =>
          circle.points
            .slice(1)
            .map((point, index) =>
              segmentDistance(x, y, circle.points[index]!, point),
            ),
        ),
      ]
      const candidate = Math.min(...distances)
      if (candidate <= bestDistance) {
        best = { objectId: object.id, anchorIndex: null }
        bestDistance = candidate
      }
      continue
    }
    if (object.type === 'fibonacciSpiral') {
      const spiral = fibonacciSpiralGeometryFor(
        object.anchors,
        bars,
        viewport,
        geometry,
        scale,
      )
      if (!spiral) continue
      const candidate = Math.min(
        ...spiral.points
          .slice(1)
          .map((point, index) =>
            segmentDistance(x, y, spiral.points[index]!, point),
          ),
      )
      if (candidate <= bestDistance) {
        best = { objectId: object.id, anchorIndex: null }
        bestDistance = candidate
      }
      continue
    }
    if (object.type === 'fibonacciWedge') {
      const wedge = fibonacciWedgeGeometryFor(
        object.anchors,
        bars,
        viewport,
        geometry,
        scale,
      )
      if (!wedge) continue
      const distances = [
        ...wedge.boundaries.map(([start, end]) =>
          segmentDistance(x, y, start, end),
        ),
        ...wedge.levels.flatMap((level) =>
          level.points
            .slice(1)
            .map((point, pointIndex) =>
              segmentDistance(x, y, level.points[pointIndex]!, point),
            ),
        ),
      ]
      const candidate = Math.min(...distances)
      const fill = wedge.fill
      let inside = false
      for (
        let current = 0, previous = fill.length - 1;
        current < fill.length;
        previous = current++
      ) {
        const a = fill[current]!
        const b = fill[previous]!
        if (
          a.y > y !== b.y > y &&
          x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x
        )
          inside = !inside
      }
      if (inside || candidate <= bestDistance) {
        best = { objectId: object.id, anchorIndex: null }
        bestDistance = inside ? 0 : candidate
      }
      continue
    }
    if (object.type === 'brush' || object.type === 'highlighter') {
      const path = brushPathPointsFor(
        object.anchors,
        bars,
        viewport,
        geometry,
        scale,
      )
      const candidate = Math.min(
        ...path
          .slice(1)
          .map((point, pointIndex) =>
            segmentDistance(x, y, path[pointIndex]!, point),
          ),
      )
      if (candidate <= bestDistance) {
        best = { objectId: object.id, anchorIndex: null }
        bestDistance = candidate
      }
      continue
    }
    if (object.type === 'gannFan') {
      const paths = gannFanPathsFor(
        object.anchors,
        bars,
        viewport,
        geometry,
        scale,
      )
      const candidate = Math.min(
        ...paths.map(({ segment }) =>
          segmentDistance(x, y, segment[0], segment[1]),
        ),
      )
      if (candidate <= bestDistance) {
        best = { objectId: object.id, anchorIndex: null }
        bestDistance = candidate
      }
      continue
    }
    if (object.type === 'fibonacciChannel') {
      const paths = fibonacciChannelPathsFor(
        object.anchors,
        bars,
        viewport,
        geometry,
        scale,
      )
      const candidate = Math.min(
        ...paths.map(({ segment }) =>
          segmentDistance(x, y, segment[0], segment[1]),
        ),
      )
      if (candidate <= bestDistance) {
        best = { objectId: object.id, anchorIndex: null }
        bestDistance = candidate
      }
      continue
    }
    if (object.type === 'longPosition' || object.type === 'shortPosition') {
      const entry = object.anchors[0]
      const stop = object.anchors[1]
      if (!entry || !stop) continue
      const metrics = calculatePositionMetrics(
        object.type === 'longPosition' ? 'long' : 'short',
        entry.price,
        stop.price,
        scale.mode,
      )
      if (!metrics) continue
      const targetPoint = drawingAnchorToPoint(
        { time: stop.time, price: metrics.targetPrice },
        bars,
        viewport,
        geometry,
        scale,
      )
      if (!targetPoint) continue
      const left = Math.min(points[0]!.x, points[1]!.x)
      const right = Math.max(points[0]!.x, points[1]!.x)
      const top = Math.min(points[0]!.y, points[1]!.y, targetPoint.y)
      const bottom = Math.max(points[0]!.y, points[1]!.y, targetPoint.y)
      if (
        x >= left - tolerance &&
        x <= right + tolerance &&
        y >= top - tolerance &&
        y <= bottom + tolerance
      )
        return { objectId: object.id, anchorIndex: null }
      continue
    }
    const paths =
      object.type === 'fibonacciRetracement'
        ? fibonacciPathsFor(object, bars, viewport, geometry, scale)
        : pathsFor(object.type, object.anchors, points, geometry)
    const candidate = Math.min(
      ...paths.map(([a, b]) => segmentDistance(x, y, a, b)),
    )
    if (candidate <= bestDistance) {
      best = { objectId: object.id, anchorIndex: null }
      bestDistance = candidate
    }
  }
  return best
}

type Point = { x: number; y: number }

function fibonacciPathsFor(
  object: DrawingObject,
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
): [Point, Point][] {
  const first = object.anchors[0]
  const second = object.anchors[1]
  if (!first || !second) return []
  const firstPoint = drawingAnchorToPoint(
    first,
    bars,
    viewport,
    geometry,
    scale,
  )
  const secondPoint = drawingAnchorToPoint(
    second,
    bars,
    viewport,
    geometry,
    scale,
  )
  if (!firstPoint || !secondPoint) return []
  const left = Math.min(firstPoint.x, secondPoint.x)
  const right = Math.max(firstPoint.x, secondPoint.x)
  const paths: [Point, Point][] = []
  for (const level of object.fibLevels ?? createDefaultFibonacciLevels()) {
    if (!level.visible) continue
    const price = calculateFibonacciLevelPrice(
      first.price,
      second.price,
      level.coefficient,
      scale.mode,
    )
    if (price === null) continue
    const point = drawingAnchorToPoint(
      { time: first.time, price },
      bars,
      viewport,
      geometry,
      scale,
    )
    if (!point) continue
    paths.push([
      { x: left, y: point.y },
      { x: right, y: point.y },
    ])
  }
  return paths
}

function fibonacciExtensionPathsFor(
  object: DrawingObject,
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
): [Point, Point][] {
  const impulseStart = object.anchors[0]
  const impulseEnd = object.anchors[1]
  const pullback = object.anchors[2]
  if (!impulseStart || !impulseEnd || !pullback) return []
  const right = geometry.plotX + geometry.plotWidth
  const paths: [Point, Point][] = []
  for (const ratio of FIBONACCI_EXTENSION_RATIOS) {
    const price = calculateFibonacciExtensionPrice(
      impulseStart.price,
      impulseEnd.price,
      pullback.price,
      ratio,
      scale.mode,
    )
    if (price === null) continue
    const point = drawingAnchorToPoint(
      { time: pullback.time, price },
      bars,
      viewport,
      geometry,
      scale,
    )
    if (!point) continue
    paths.push([point, { x: right, y: point.y }])
  }
  return paths
}

function distance(x: number, y: number, px: number, py: number): number {
  return Math.hypot(x - px, y - py)
}

function ellipseContains(
  x: number,
  y: number,
  first: Point,
  second: Point,
  tolerance: number,
): boolean {
  const radiusX = Math.abs(second.x - first.x) / 2
  const radiusY = Math.abs(second.y - first.y) / 2
  if (!(radiusX > 0 && radiusY > 0)) return false
  const normalizedRadius = Math.hypot(
    (x - (first.x + second.x) / 2) / radiusX,
    (y - (first.y + second.y) / 2) / radiusY,
  )
  const normalizedTolerance =
    tolerance / Math.max(1, Math.min(radiusX, radiusY))
  return normalizedRadius <= 1 + normalizedTolerance
}

function pathsFor(
  type: DrawingObject['type'],
  anchors: DrawingObject['anchors'],
  points: readonly Point[],
  geometry: ChartGeometry,
): [Point, Point][] {
  const a = points[0]!
  const b = points[1] ?? a
  if (type === 'horizontalLine')
    return [
      [
        { x: geometry.plotX, y: a.y },
        { x: geometry.plotX + geometry.plotWidth, y: a.y },
      ],
    ]
  if (type === 'horizontalRay')
    return [[a, { x: geometry.plotX + geometry.plotWidth, y: a.y }]]
  if (type === 'verticalLine')
    return [
      [
        { x: a.x, y: 0 },
        { x: a.x, y: geometry.plotHeight },
      ],
    ]
  if (type === 'trianglePattern' && points.length === 3)
    return [
      [points[0]!, points[1]!],
      [points[1]!, points[2]!],
      [points[2]!, points[0]!],
    ]
  if (type === 'doubleTopBottomPattern') {
    const pattern = doubleTopBottomGeometry(
      anchors,
      points,
      geometry.plotX + geometry.plotWidth,
    )
    return [
      ...pattern.outline.map(([start, end]): [Point, Point] => [start, end]),
      ...(pattern.neckline
        ? [[pattern.neckline[0], pattern.neckline[1]] as [Point, Point]]
        : []),
    ]
  }
  if (type === 'elliottImpulseWave')
    return elliottImpulseWaveGeometry(points).segments.map(
      ([start, end]): [Point, Point] => [start, end],
    )
  if (type === 'elliottCorrectionWave')
    return elliottCorrectionWaveGeometry(points).segments.map(
      ([start, end]): [Point, Point] => [start, end],
    )
  if (type === 'pitchfork') {
    const fork = pitchforkGeometry(points, geometry)
    return fork
      ? [fork.median, fork.upper, fork.lower].filter(
          (segment): segment is [Point, Point] => segment !== null,
        )
      : []
  }
  if (type === 'headAndShouldersPattern') {
    const paths: [Point, Point][] = []
    for (let index = 1; index < points.length; index++)
      paths.push([points[index - 1]!, points[index]!])
    if (points.length >= 4) paths.push([points[1]!, points[3]!])
    return paths
  }
  if (type === 'crossLine')
    return [
      [
        { x: geometry.plotX, y: a.y },
        { x: geometry.plotX + geometry.plotWidth, y: a.y },
      ],
      [
        { x: a.x, y: 0 },
        { x: a.x, y: geometry.plotHeight },
      ],
    ]
  if (type === 'extendedLine') {
    const segment = extendedLineSegment(a, b, geometry)
    return segment ? [segment] : []
  }
  if (type === 'arrowLine') {
    const arrow = arrowLineGeometryFor(a, b)
    return arrow
      ? [
          arrow.shaft,
          [arrow.head[0], arrow.head[1]],
          [arrow.head[1], arrow.head[2]],
          [arrow.head[2], arrow.head[0]],
        ]
      : []
  }
  if (type === 'polyline') return polylineSegmentsFor(points)
  if (type === 'curve') {
    const start = points[0]
    const end = points[1]
    const control = points[2]
    if (!start || !end || !control) return []
    const sampled = quadraticCurvePointsFor(start, control, end)
    if (!sampled) return []
    return sampled.slice(1).map((point, index) => [sampled[index]!, point])
  }
  if (type === 'doubleCurve') {
    const start = points[0]
    const end = points[1]
    const firstControl = points[2]
    const secondControl = points[3]
    if (!start || !end || !firstControl || !secondControl) return []
    const first = quadraticCurvePointsFor(start, firstControl, end)
    const second = quadraticCurvePointsFor(start, secondControl, end)
    if (!first || !second) return []
    return [first, second].flatMap((path) =>
      path
        .slice(1)
        .map((point, index) => [path[index]!, point] as [Point, Point]),
    )
  }
  if (type === 'ray') {
    const right = geometry.plotX + geometry.plotWidth
    const delta = b.x - a.x
    const endY =
      Math.abs(delta) < 1e-9 ? b.y : a.y + ((right - a.x) / delta) * (b.y - a.y)
    return [[a, { x: right, y: endY }]]
  }
  if (type === 'rectangle') {
    const l = Math.min(a.x, b.x),
      r = Math.max(a.x, b.x),
      t = Math.min(a.y, b.y),
      bottom = Math.max(a.y, b.y)
    const tl = { x: l, y: t },
      tr = { x: r, y: t },
      br = { x: r, y: bottom },
      bl = { x: l, y: bottom }
    return [
      [tl, tr],
      [tr, br],
      [br, bl],
      [bl, tl],
    ]
  }
  return [[a, b]]
}

function segmentDistance(x: number, y: number, a: Point, b: Point): number {
  const dx = b.x - a.x,
    dy = b.y - a.y
  if (dx === 0 && dy === 0) return distance(x, y, a.x, a.y)
  const t = Math.max(
    0,
    Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)),
  )
  return distance(x, y, a.x + t * dx, a.y + t * dy)
}
