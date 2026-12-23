import { describe, expect, it } from 'vitest'
import { priceLabelGeometryFor } from './priceLabel.js'
import { layoutTextAnnotation } from './textAnnotation.js'

const plot = { plotX: 50, plotWidth: 600, plotHeight: 400 }
const label = '123.45'
const layout = layoutTextAnnotation(label)

describe('Price Label geometry', () => {
  it('places the compact box to the right and links it to the exact anchor', () => {
    const anchor = { x: 200, y: 200 }
    const result = priceLabelGeometryFor(anchor, label, plot)!
    expect(result.anchor).toEqual(anchor)
    expect(result.box.x).toBe(anchor.x + 8)
    expect(result.box.y + result.box.height / 2).toBeCloseTo(anchor.y)
    expect(result.connector[0]).toEqual(anchor)
    expect(result.connector[1].x).toBe(result.box.x)
  })

  it('flips the box to the left when there is no room on the right', () => {
    const anchor = { x: plot.plotX + plot.plotWidth - 4, y: 200 }
    const result = priceLabelGeometryFor(anchor, label, plot)!
    expect(result.box.x).toBeLessThan(anchor.x)
    expect(result.box.x + result.box.width).toBeLessThanOrEqual(
      plot.plotX + plot.plotWidth,
    )
    expect(result.connector[1].x).toBe(result.box.x + result.box.width)
  })

  it('keeps the box within the plot at the top and bottom edges', () => {
    const top = priceLabelGeometryFor({ x: 180, y: 0 }, label, plot)!
    const bottom = priceLabelGeometryFor(
      { x: 180, y: plot.plotHeight },
      label,
      plot,
    )!
    expect(top.box.y).toBe(0)
    expect(bottom.box.y + bottom.box.height).toBe(plot.plotHeight)
  })

  it('rejects empty text, invalid points and boxes larger than the plot', () => {
    expect(
      priceLabelGeometryFor({ x: Number.NaN, y: 10 }, label, plot),
    ).toBeNull()
    expect(priceLabelGeometryFor({ x: 10, y: 10 }, ' ', plot)).toBeNull()
    expect(
      priceLabelGeometryFor({ x: 10, y: 10 }, 'a'.repeat(80), {
        ...plot,
        plotWidth: layout.width - 1,
      }),
    ).toBeNull()
  })
})
