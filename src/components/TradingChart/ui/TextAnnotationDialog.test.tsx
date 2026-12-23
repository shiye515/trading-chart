import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createRef, type ComponentProps } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { lightTheme, themeVariables } from '../theme.js'
import { TextAnnotationDialog } from './TextAnnotationDialog.js'

afterEach(cleanup)

const renderDialog = (
  props: Partial<ComponentProps<typeof TextAnnotationDialog>> = {},
) =>
  render(
    <TextAnnotationDialog
      open
      triggerRef={createRef<HTMLButtonElement>()}
      variables={themeVariables(lightTheme)}
      onClose={() => {}}
      onSave={() => {}}
      {...props}
    />,
  )

describe('TextAnnotationDialog', () => {
  it('requires nonempty text and saves literal multiline content', () => {
    const onSave = vi.fn()
    renderDialog({ onSave })
    const save = screen.getByRole('button', { name: 'Save text' })
    const input = screen.getByRole('textbox', { name: 'Text annotation' })
    expect(save).toBeDisabled()
    fireEvent.change(input, { target: { value: 'Support\nconfirmed' } })
    expect(save).not.toBeDisabled()
    fireEvent.click(save)
    expect(onSave).toHaveBeenCalledExactlyOnceWith('Support\nconfirmed')
  })

  it('trims whitespace-only boundaries and cancels without saving', () => {
    const onSave = vi.fn()
    const onClose = vi.fn()
    renderDialog({ onSave, onClose })
    fireEvent.change(screen.getByRole('textbox', { name: 'Text annotation' }), {
      target: { value: '  note  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save text' }))
    expect(onSave).toHaveBeenCalledExactlyOnceWith('note')
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('does not save empty or whitespace-only text', () => {
    const onSave = vi.fn()
    renderDialog({ onSave })
    const input = screen.getByRole('textbox', { name: 'Text annotation' })
    fireEvent.change(input, { target: { value: '   ' } })
    expect(screen.getByRole('button', { name: 'Save text' })).toBeDisabled()
    fireEvent.submit(input.closest('form')!)
    expect(onSave).not.toHaveBeenCalled()
  })

  it('cancels with Escape without saving', () => {
    const onSave = vi.fn()
    const onClose = vi.fn()
    renderDialog({ onSave, onClose })
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Text annotation' }), {
      key: 'Escape',
    })
    expect(onClose).toHaveBeenCalledOnce()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('supports Callout-specific text labels and save action', () => {
    const onSave = vi.fn()
    renderDialog({
      title: 'Callout text',
      fieldLabel: 'Callout text',
      saveLabel: 'Save callout',
      onSave,
    })
    fireEvent.change(screen.getByRole('textbox', { name: 'Callout text' }), {
      target: { value: 'Resistance' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save callout' }))
    expect(onSave).toHaveBeenCalledExactlyOnceWith('Resistance')
  })

  it('allows an empty Price Note because its price value is automatic', () => {
    const onSave = vi.fn()
    renderDialog({
      title: 'Price Note',
      fieldLabel: 'Note',
      saveLabel: 'Save Price Note',
      allowEmpty: true,
      onSave,
    })
    const save = screen.getByRole('button', { name: 'Save Price Note' })
    expect(save).not.toBeDisabled()
    fireEvent.click(save)
    expect(onSave).toHaveBeenCalledExactlyOnceWith('')
  })
})
