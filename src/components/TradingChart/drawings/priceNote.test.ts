import { describe, expect, it } from 'vitest'
import { priceNoteTextFor } from './priceNote.js'

describe('priceNoteTextFor', () => {
  it('places an optional note below the formatted anchor price', () => {
    expect(priceNoteTextFor('101.25', 'Resistance')).toBe('101.25\nResistance')
  })

  it('shows only the price when the optional note is empty', () => {
    expect(priceNoteTextFor('101.25', '')).toBe('101.25')
    expect(priceNoteTextFor('101.25', '   ')).toBe('101.25')
  })

  it('preserves note line breaks and uses an updated price value', () => {
    expect(priceNoteTextFor('102.00', 'Support\nconfirmed')).toBe(
      '102.00\nSupport\nconfirmed',
    )
  })
})
