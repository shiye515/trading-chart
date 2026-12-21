import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PriceAlert } from '../priceAlerts.js'
import { lightTheme, themeVariables } from '../theme.js'
import { PriceAlertsDialog } from './PriceAlertsDialog.js'

afterEach(cleanup)

const variables = themeVariables(lightTheme)
const alerts: PriceAlert[] = [
  {
    id: 'alert-1',
    price: 123.456,
    direction: 'up',
    status: 'active',
    previousClose: 120,
  },
  {
    id: 'alert-2',
    price: 100,
    direction: 'down',
    status: 'triggered',
    previousClose: 99,
    triggeredAt: 1,
  },
]

function mount(
  overrides: Partial<Parameters<typeof PriceAlertsDialog>[0]> = {},
) {
  const onClose = vi.fn()
  const onCreate = vi.fn()
  const onRemove = vi.fn()
  const props = {
    open: true,
    triggerRef: createRef<HTMLElement>(),
    variables,
    initialPrice: 123.456,
    alerts,
    onClose,
    onCreate,
    onRemove,
    ...overrides,
  }
  render(<PriceAlertsDialog {...props} />)
  return { onClose, onCreate, onRemove }
}

describe('PriceAlertsDialog', () => {
  it('creates a direction-selected alert at the supplied threshold', () => {
    const { onCreate } = mount({ alerts: [] })
    expect(screen.getByRole('spinbutton', { name: 'Alert price' })).toHaveValue(
      123.456,
    )
    fireEvent.change(
      screen.getByRole('combobox', { name: 'Crossing direction' }),
      {
        target: { value: 'down' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Create price alert' }))
    expect(onCreate).toHaveBeenCalledWith(123.456, 'down')
  })

  it('lists active and triggered alerts and removes the selected item', () => {
    const { onRemove } = mount()
    expect(
      screen.getByRole('list', { name: 'Price alerts' }),
    ).toHaveTextContent('Crosses up · Active')
    expect(
      screen.getByRole('list', { name: 'Price alerts' }),
    ).toHaveTextContent('Crosses down · Triggered')
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove price alert 123.46' }),
    )
    expect(onRemove).toHaveBeenCalledWith('alert-1')
  })

  it('does not create an empty or non-finite price', () => {
    const { onCreate } = mount({ initialPrice: null, alerts: [] })
    const create = screen.getByRole('button', { name: 'Create price alert' })
    expect(create).toBeDisabled()
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Alert price' }), {
      target: { value: 'Infinity' },
    })
    expect(create).toBeDisabled()
    expect(onCreate).not.toHaveBeenCalled()
  })
})
