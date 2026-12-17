import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { ensureStyles } from '../styles.js'
import { lightTheme, themeVariables } from '../theme.js'
import { SnapshotMenu } from './SnapshotMenu.js'

beforeAll(ensureStyles)
afterEach(cleanup)

const variables = themeVariables(lightTheme)

function mount(
  overrides: Partial<React.ComponentProps<typeof SnapshotMenu>> = {},
) {
  const props = {
    canvasAvailable: true,
    clipboardAvailable: true,
    variables,
    onDownload: vi.fn(),
    onCopy: vi.fn(),
    ...overrides,
  }
  return { ...render(<SnapshotMenu {...props} />), props }
}

describe('SnapshotMenu', () => {
  it('opens an accessible menu with Download and Copy image options', async () => {
    mount()
    const trigger = screen.getByRole('button', { name: 'Snapshot' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(trigger)
    const menu = await screen.findByRole('menu', { name: 'Snapshot options' })
    expect(
      within(menu).getByRole('menuitem', { name: 'Download image' }),
    ).toBeInTheDocument()
    expect(
      within(menu).getByRole('menuitem', { name: 'Copy image' }),
    ).toBeInTheDocument()
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    fireEvent.keyDown(menu, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(document.activeElement).toBe(trigger)
  })

  it('dispatches each action and closes the menu', async () => {
    const { props } = mount()
    fireEvent.click(screen.getByRole('button', { name: 'Snapshot' }))
    fireEvent.click(
      await screen.findByRole('menuitem', { name: 'Download image' }),
    )
    await waitFor(() => expect(props.onDownload).toHaveBeenCalledOnce())
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())

    fireEvent.click(screen.getByRole('button', { name: 'Snapshot' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Copy image' }))
    await waitFor(() => expect(props.onCopy).toHaveBeenCalledOnce())
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  })

  it('keeps Download available and explains unsupported image clipboard', async () => {
    const { props } = mount({ clipboardAvailable: false })
    fireEvent.click(screen.getByRole('button', { name: 'Snapshot' }))
    const menu = await screen.findByRole('menu', { name: 'Snapshot options' })
    expect(
      within(menu).getByRole('menuitem', { name: 'Download image' }),
    ).toBeEnabled()
    const copy = within(menu).getByRole('menuitem', { name: 'Copy image' })
    expect(copy).toHaveAttribute('aria-disabled', 'true')
    expect(copy).toHaveAttribute(
      'aria-description',
      'Image clipboard is not supported in this browser.',
    )
    expect(copy).toHaveAttribute(
      'title',
      'Image clipboard is not supported in this browser.',
    )
    fireEvent.click(copy)
    expect(props.onCopy).not.toHaveBeenCalled()
  })

  it('disables the Snapshot button when Canvas PNG export is unavailable', () => {
    mount({ canvasAvailable: false })
    const trigger = screen.getByRole('button', { name: 'Snapshot' })
    expect(trigger).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(trigger)
    expect(screen.queryByRole('menu')).toBeNull()
  })
})
