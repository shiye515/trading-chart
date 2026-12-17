import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { useRef, useState, type ReactElement } from 'react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { ensureStyles } from '../styles.js'
import { lightTheme, themeVariables } from '../theme.js'
import { Menu, MenuGroup, MenuItem } from './Menu.js'

beforeAll(ensureStyles)
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const variables = themeVariables(lightTheme)

interface HarnessProps {
  onSelect: (choice: string) => void
  point?: { x: number; y: number }
  /** Items of the menu: label, checked, disabled. */
  items?: {
    label: string
    checked?: boolean
    disabled?: boolean
    unavailableHint?: string
  }[]
}

/** A trigger button and a menu with the given items, in two groups. */
function Harness({
  onSelect,
  point,
  items = [
    { label: 'Alpha', checked: false },
    { label: 'Beta', checked: true },
    { label: 'Gamma', checked: false, disabled: true },
    { label: 'Delta' },
  ],
}: HarnessProps): ReactElement {
  const anchorRef = useRef<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
      >
        Trigger
      </button>
      <Menu
        open={open}
        point={point}
        anchorRef={anchorRef}
        onClose={() => setOpen(false)}
        label="Choices"
        variables={variables}
      >
        <MenuGroup label="First">
          {items.slice(0, 2).map((item) => (
            <MenuItem
              key={item.label}
              checked={item.checked}
              disabled={item.disabled}
              unavailableHint={item.unavailableHint}
              onSelect={() => onSelect(item.label.toLowerCase())}
            >
              {item.label}
            </MenuItem>
          ))}
        </MenuGroup>
        <MenuGroup label="Second">
          {items.slice(2).map((item) =>
            item.checked === undefined ? (
              <MenuItem
                key={item.label}
                disabled={item.disabled}
                unavailableHint={item.unavailableHint}
                onSelect={() => onSelect(item.label.toLowerCase())}
              >
                {item.label}
              </MenuItem>
            ) : (
              <MenuItem
                key={item.label}
                checked={item.checked}
                disabled={item.disabled}
                unavailableHint={item.unavailableHint}
                onSelect={() => onSelect(item.label.toLowerCase())}
              >
                {item.label}
              </MenuItem>
            ),
          )}
        </MenuGroup>
      </Menu>
    </>
  )
}

const openMenu = async (): Promise<HTMLElement> => {
  fireEvent.click(screen.getByRole('button', { name: 'Trigger' }))
  return screen.findByRole('menu', { name: 'Choices' })
}

const rect = (partial: Partial<DOMRect>): DOMRect =>
  ({
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    width: 0,
    height: 0,
    x: 0,
    y: 0,
    toJSON: () => ({}),
    ...partial,
  }) as DOMRect

const mockTriggerRect = (partial: Partial<DOMRect>): void => {
  vi.spyOn(
    screen.getByRole('button', { name: 'Trigger' }),
    'getBoundingClientRect',
  ).mockReturnValue(rect(partial))
}

describe('Menu', () => {
  it('renders nothing while closed', () => {
    render(<Harness onSelect={() => {}} />)
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('renders in a portal at the end of the document body', async () => {
    const { container } = render(<Harness onSelect={() => {}} />)
    const menu = await openMenu()
    expect(document.body.lastElementChild).toBe(menu)
    expect(container.contains(menu)).toBe(false)
    expect(getComputedStyle(menu).position).toBe('fixed')
    expect(menu.style.getPropertyValue('--tc-menu-background')).toBe('#ffffff')
  })

  it('names its groups and gives radio and plain items their roles', async () => {
    render(<Harness onSelect={() => {}} />)
    await openMenu()
    const menu = screen.getByRole('menu', { name: 'Choices' })
    const groups = within(menu).getAllByRole('group')
    expect(groups.map((group) => group.getAttribute('aria-label'))).toEqual([
      'First',
      'Second',
    ])
    const radios = within(menu).getAllByRole('menuitemradio')
    expect(radios.map((item) => item.textContent)).toEqual([
      'Alpha',
      'Beta',
      'Gamma',
    ])
    expect(within(menu).getByRole('menuitem')).toHaveTextContent('Delta')
    expect(within(menu).getByRole('menuitem')).not.toHaveAttribute(
      'aria-checked',
    )
    expect(
      within(menu).getByRole('menuitemradio', { checked: true }),
    ).toHaveTextContent('Beta')
    expect(groups[0].querySelector('.tc-menu__heading')).toHaveTextContent(
      'First',
    )
  })

  it('opens 2px below the trigger and aligned with its left edge', async () => {
    render(<Harness onSelect={() => {}} />)
    mockTriggerRect({ top: 100, bottom: 130, left: 200 })
    const menu = await openMenu()
    expect(menu.style.top).toBe('132px')
    expect(menu.style.left).toBe('200px')
  })

  it('positions a context menu beside the point and flips near viewport edges', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(160)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(240)
    const { rerender } = render(
      <Harness onSelect={vi.fn()} point={{ x: 50, y: 40 }} />,
    )
    const menu = await openMenu()
    expect(menu.style.left).toBe('52px')
    expect(menu.style.top).toBe('42px')
    rerender(
      <Harness
        onSelect={vi.fn()}
        point={{ x: window.innerWidth - 20, y: window.innerHeight - 20 }}
      />,
    )
    expect(menu.style.left).toBe(`${window.innerWidth - 182}px`)
    expect(menu.style.top).toBe(`${window.innerHeight - 262}px`)
    rerender(
      <Harness
        onSelect={vi.fn()}
        point={{ x: window.innerWidth - 1, y: window.innerHeight - 1 }}
      />,
    )
    expect(menu.style.left).toBe(`${window.innerWidth - 168}px`)
    expect(menu.style.top).toBe(`${window.innerHeight - 248}px`)
    rerender(<Harness onSelect={vi.fn()} point={{ x: 0, y: 0 }} />)
    expect(menu.style.left).toBe('8px')
    expect(menu.style.top).toBe('8px')
  })

  it('opens upwards when there is no room below', async () => {
    render(<Harness onSelect={() => {}} />)
    mockTriggerRect({ top: 600, bottom: 630, left: 40 })
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(200)
    const menu = await openMenu()
    expect(menu.style.top).toBe('398px')
  })

  it('stays below when there is no room above either', async () => {
    render(<Harness onSelect={() => {}} />)
    mockTriggerRect({ top: 10, bottom: 20 })
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(760)
    const menu = await openMenu()
    expect(menu.style.top).toBe('22px')
  })

  it('slides left so that it stays inside the viewport', async () => {
    render(<Harness onSelect={() => {}} />)
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(400)
    mockTriggerRect({ left: 390 })
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100)
    const menu = await openMenu()
    expect(menu.style.left).toBe('292px')
  })

  it('focuses the checked item, or the first enabled one', async () => {
    render(<Harness onSelect={() => {}} />)
    await openMenu()
    expect(document.activeElement).toHaveTextContent('Beta')
    cleanup()

    render(
      <Harness
        onSelect={() => {}}
        items={[
          { label: 'Alpha', checked: false },
          { label: 'Beta', checked: false },
          { label: 'Gamma' },
          { label: 'Delta', disabled: true },
        ]}
      />,
    )
    await openMenu()
    expect(document.activeElement).toHaveTextContent('Alpha')
    cleanup()

    render(
      <Harness
        onSelect={() => {}}
        items={[
          { label: 'Alpha', checked: false, disabled: true },
          { label: 'Beta', checked: false },
          { label: 'Gamma' },
          { label: 'Delta' },
        ]}
      />,
    )
    await openMenu()
    expect(document.activeElement).toHaveTextContent('Beta')
  })

  it('moves focus with the arrow keys, skipping disabled items and wrapping', async () => {
    render(<Harness onSelect={() => {}} />)
    const menu = await openMenu()
    const items = [
      ...within(menu).getAllByRole('menuitemradio'),
      within(menu).getByRole('menuitem'),
    ]
    fireEvent.keyDown(menu, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[3])
    fireEvent.keyDown(menu, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[0])
    fireEvent.keyDown(menu, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(items[3])
    fireEvent.keyDown(menu, { key: 'End' })
    expect(document.activeElement).toBe(items[3])
    fireEvent.keyDown(menu, { key: 'Home' })
    expect(document.activeElement).toBe(items[0])
  })

  it('selects the focused item with Enter or Space and closes', async () => {
    const onSelect = vi.fn()
    render(<Harness onSelect={onSelect} />)
    const menu = await openMenu()
    fireEvent.keyDown(menu, { key: 'End' })
    fireEvent.keyDown(menu, { key: 'Enter' })
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('delta')

    cleanup()
    onSelect.mockClear()
    render(<Harness onSelect={onSelect} />)
    const again = await openMenu()
    fireEvent.keyDown(again, { key: 'ArrowUp' })
    fireEvent.keyDown(again, { key: ' ' })
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('alpha')
  })

  it('returns focus to the trigger after a selection', async () => {
    const onSelect = vi.fn()
    render(<Harness onSelect={onSelect} />)
    const menu = await openMenu()
    fireEvent.click(within(menu).getByText('Alpha'))
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('alpha')
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Trigger' }),
    )
  })

  it('ignores a disabled item', async () => {
    const onSelect = vi.fn()
    render(<Harness onSelect={onSelect} />)
    const menu = await openMenu()
    const gamma = within(menu).getByRole('menuitemradio', { name: 'Gamma' })
    expect(gamma).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(gamma)
    expect(onSelect).not.toHaveBeenCalled()
    expect(screen.getByRole('menu')).toBeInTheDocument()
  })

  it('announces why a disabled item is unavailable', async () => {
    const hint = 'Image clipboard is not supported in this browser.'
    render(
      <Harness
        onSelect={() => {}}
        items={[{ label: 'Copy image', disabled: true, unavailableHint: hint }]}
      />,
    )
    const menu = await openMenu()
    const copy = within(menu).getByRole('menuitem', { name: 'Copy image' })
    expect(copy).toHaveAttribute('aria-disabled', 'true')
    expect(copy).toHaveAttribute('aria-description', hint)
    expect(copy).toHaveAttribute('title', hint)
  })

  it('closes on Escape and gives focus back to the trigger', async () => {
    render(<Harness onSelect={() => {}} />)
    await openMenu()
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: 'Escape',
    })
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Trigger' }),
    )
  })

  it('closes on Tab and leaves focus to the browser', async () => {
    render(<Harness onSelect={() => {}} />)
    await openMenu()
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Tab' })
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  })

  it('closes on a press outside, but not inside or on the trigger', async () => {
    render(<Harness onSelect={() => {}} />)
    const menu = await openMenu()
    fireEvent.pointerDown(within(menu).getByText('Alpha'))
    expect(screen.getByRole('menu')).toBeInTheDocument()
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Trigger' }))
    expect(screen.getByRole('menu')).toBeInTheDocument()
    fireEvent.pointerDown(document.body)
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  })

  it('closes when focus moves elsewhere', async () => {
    render(
      <>
        <Harness onSelect={() => {}} />
        <button type="button">Elsewhere</button>
      </>,
    )
    await openMenu()
    screen.getByRole('button', { name: 'Elsewhere' }).focus()
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  })

  it('closes when the window is resized', async () => {
    render(<Harness onSelect={() => {}} />)
    await openMenu()
    window.dispatchEvent(new Event('resize'))
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  })
})
