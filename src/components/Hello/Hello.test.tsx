import { render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Hello } from './Hello.js'

describe('Hello', () => {
  it('renders the default greeting', () => {
    render(<Hello />)
    expect(screen.getByText('Hello, World!')).toBeInTheDocument()
  })

  it('greets the given name', () => {
    render(<Hello name="Charts" />)
    expect(screen.getByText('Hello, Charts!')).toBeInTheDocument()
  })

  it('carries only the base class by default', () => {
    const { container } = render(<Hello />)
    expect(container.firstElementChild).toHaveAttribute('class', 'tc-hello')
  })

  it('appends extra class names after the base class', () => {
    const { container } = render(<Hello className="extra another" />)
    expect(container.firstElementChild).toHaveAttribute(
      'class',
      'tc-hello extra another',
    )
  })

  it('renders identical markup on the server', () => {
    expect(renderToStaticMarkup(<Hello name="SSR" />)).toBe(
      '<div class="tc-hello">Hello, SSR!</div>',
    )
  })
})
