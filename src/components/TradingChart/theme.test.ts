import { describe, expect, it } from 'vitest'
import {
  darkTheme,
  isChartThemeId,
  lightTheme,
  resolveTheme,
  themeVariables,
} from './theme.js'

const measured = {
  light: { background: '#ffffff', frame: '#ebebeb', textColor: '#0f0f0f' },
  dark: { background: '#0f0f0f', frame: '#2e2e2e', textColor: '#dbdbdb' },
}

describe('themes', () => {
  it('define the same set of tokens', () => {
    expect(Object.keys(darkTheme).sort()).toEqual(
      Object.keys(lightTheme).sort(),
    )
  })

  it('match the colours measured on the demo', () => {
    for (const theme of [lightTheme, darkTheme]) {
      expect(theme.background).toBe(measured[theme.id].background)
      expect(theme.frame).toBe(measured[theme.id].frame)
      expect(theme.textColor).toBe(measured[theme.id].textColor)
      expect(theme.upColor).toBe('#089981')
      expect(theme.downColor).toBe('#f23645')
    }
  })

  it('resolve ids to themes and reject anything else', () => {
    expect(resolveTheme('light')).toBe(lightTheme)
    expect(resolveTheme('dark')).toBe(darkTheme)
    expect(isChartThemeId('dark')).toBe(true)
    expect(isChartThemeId('blue')).toBe(false)
  })
})

describe('themeVariables', () => {
  it('exposes every shell token as a --tc- custom property', () => {
    for (const theme of [lightTheme, darkTheme]) {
      const variables = themeVariables(theme)
      expect(Object.keys(variables)).toHaveLength(Object.keys(theme).length - 1)
      for (const [key, value] of Object.entries(theme)) {
        if (key === 'id') continue
        const name = key.replace(
          /[A-Z]/g,
          (letter) => `-${letter.toLowerCase()}`,
        )
        expect(variables).toHaveProperty(`--tc-${name}`, value)
      }
    }
  })

  it('follows the theme it is given', () => {
    const variables = themeVariables(darkTheme)
    expect(variables['--tc-background']).toBe('#0f0f0f')
    expect(variables['--tc-menu-background']).toBe(darkTheme.menuBackground)
    expect(variables['--tc-hover-color']).toBe(darkTheme.hoverColor)
  })
})
