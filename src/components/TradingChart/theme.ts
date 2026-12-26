/**
 * Theme tokens shared by the canvas renderer and the DOM shell.
 *
 * The renderer reads the TypeScript object directly. The shell reads the
 * same values as `--tc-*` custom properties (see `themeVariables`), so the
 * canvas and the chrome always agree.
 */
export type ChartThemeId = 'light' | 'dark'

export interface ChartTheme {
  id: ChartThemeId
  /** Plot background; the toolbars and the bottom bar use the same colour. */
  background: string
  /** Colour of the gaps between the shell surfaces. */
  frame: string
  /** Primary text and icon colour. */
  textColor: string
  axisMajorColor: string
  axisMinorColor: string
  mutedTextColor: string
  gridColor: string
  upColor: string
  downColor: string
  lineColor: string
  areaTopColor: string
  areaBottomColor: string
  upFillColor: string
  downFillColor: string
  /** Semi-transparent, so the grid stays visible behind the volume. */
  volumeUpColor: string
  volumeDownColor: string
  crosshairColor: string
  crosshairLabelBackground: string
  crosshairLabelTextColor: string
  /** Hover background of buttons and menu items. */
  hoverColor: string
  /** Background of pressed toggles and of an expanded menu trigger. */
  activeColor: string
  /** Separators and the border above the bottom bar. */
  borderColor: string
  menuBackground: string
  menuShadow: string
  menuHeadingColor: string
  menuSelectedBackground: string
  menuSelectedTextColor: string
  tooltipBackground: string
  tooltipTextColor: string
  fontFamily: string
}

/** Optional theme token overrides applied after the selected light/dark theme. */
export type ChartThemeOverrides = Partial<Omit<ChartTheme, 'id'>>

const FONT_FAMILY =
  "-apple-system, 'system-ui', 'Trebuchet MS', Roboto, Ubuntu, sans-serif"

export const lightTheme: ChartTheme = {
  id: 'light',
  background: '#ffffff',
  frame: '#ebebeb',
  textColor: '#0f0f0f',
  axisMajorColor: '#0f0f0f',
  axisMinorColor: '#717171',
  mutedTextColor: '#707070',
  gridColor: '#d5d5d5',
  upColor: '#089981',
  downColor: '#f23645',
  lineColor: '#2962ff',
  areaTopColor: 'rgba(41, 98, 255, 0.42)',
  areaBottomColor: 'rgba(41, 98, 255, 0)',
  upFillColor: 'rgba(8, 153, 129, 0.2)',
  downFillColor: 'rgba(242, 54, 69, 0.2)',
  // Both volume fills composite to #90d5c9 / #fba8af over the white plot.
  volumeUpColor: 'rgba(33, 171, 147, 0.5)',
  volumeDownColor: 'rgba(247, 81, 95, 0.5)',
  crosshairColor: '#9598a1',
  crosshairLabelBackground: '#131722',
  crosshairLabelTextColor: '#ffffff',
  hoverColor: '#f2f2f2',
  activeColor: '#ebebeb',
  borderColor: '#ebebeb',
  menuBackground: '#ffffff',
  menuShadow: 'rgba(0, 0, 0, 0.2) 0 2px 4px 0',
  menuHeadingColor: '#808080',
  menuSelectedBackground: '#2e2e2e',
  menuSelectedTextColor: '#ffffff',
  tooltipBackground: '#2e2e2e',
  tooltipTextColor: '#f2f2f2',
  fontFamily: FONT_FAMILY,
}

export const darkTheme: ChartTheme = {
  id: 'dark',
  background: '#0f0f0f',
  frame: '#2e2e2e',
  textColor: '#dbdbdb',
  axisMajorColor: '#b8b8b8',
  axisMinorColor: '#727272',
  // Estimate for secondary shell text in dark mode.
  mutedTextColor: '#a0a0a0',
  gridColor: '#3c3c3c',
  upColor: '#089981',
  downColor: '#f23645',
  lineColor: '#6393ff',
  areaTopColor: 'rgba(99, 147, 255, 0.46)',
  areaBottomColor: 'rgba(99, 147, 255, 0)',
  upFillColor: 'rgba(8, 153, 129, 0.3)',
  downFillColor: 'rgba(242, 54, 69, 0.3)',
  // The dark theme uses brighter volume fills; over the #0f0f0f plot they
  // composite to the measured #195d52 / #833137.
  volumeUpColor: 'rgba(35, 171, 149, 0.5)',
  volumeDownColor: 'rgba(247, 83, 95, 0.5)',
  crosshairColor: '#9598a1',
  // Estimate: the crosshair label colours were not measured in dark mode.
  crosshairLabelBackground: '#363a45',
  crosshairLabelTextColor: '#ffffff',
  hoverColor: '#2e2e2e',
  activeColor: '#3d3d3d',
  borderColor: '#2e2e2e',
  menuBackground: '#1f1f1f',
  menuShadow: 'rgba(0, 0, 0, 0.4) 0 2px 4px 0',
  menuHeadingColor: '#808080',
  menuSelectedBackground: '#ffffff',
  menuSelectedTextColor: '#000000',
  tooltipBackground: '#2e2e2e',
  tooltipTextColor: '#f2f2f2',
  fontFamily: FONT_FAMILY,
}

/** Tokens the stylesheet reads as custom properties. */
const TOKEN_VARIABLES = {
  background: '--tc-background',
  frame: '--tc-frame',
  textColor: '--tc-text-color',
  axisMajorColor: '--tc-axis-major-color',
  axisMinorColor: '--tc-axis-minor-color',
  gridColor: '--tc-grid-color',
  volumeUpColor: '--tc-volume-up-color',
  volumeDownColor: '--tc-volume-down-color',
  crosshairColor: '--tc-crosshair-color',
  crosshairLabelBackground: '--tc-crosshair-label-background',
  crosshairLabelTextColor: '--tc-crosshair-label-text-color',
  mutedTextColor: '--tc-muted-text-color',
  upColor: '--tc-up-color',
  downColor: '--tc-down-color',
  lineColor: '--tc-line-color',
  areaTopColor: '--tc-area-top-color',
  areaBottomColor: '--tc-area-bottom-color',
  upFillColor: '--tc-up-fill-color',
  downFillColor: '--tc-down-fill-color',
  hoverColor: '--tc-hover-color',
  activeColor: '--tc-active-color',
  borderColor: '--tc-border-color',
  menuBackground: '--tc-menu-background',
  menuShadow: '--tc-menu-shadow',
  menuHeadingColor: '--tc-menu-heading-color',
  menuSelectedBackground: '--tc-menu-selected-background',
  menuSelectedTextColor: '--tc-menu-selected-text-color',
  tooltipBackground: '--tc-tooltip-background',
  tooltipTextColor: '--tc-tooltip-text-color',
  fontFamily: '--tc-font-family',
} as const satisfies Record<Exclude<keyof ChartTheme, 'id'>, `--tc-${string}`>

type TokenName = keyof typeof TOKEN_VARIABLES

export type ThemeVariableName = (typeof TOKEN_VARIABLES)[TokenName]

export type ThemeVariables = Record<ThemeVariableName, string>

/** Converts a theme into custom properties for the root element's `style`. */
export function themeVariables(theme: ChartTheme): ThemeVariables {
  const variables = {} as ThemeVariables
  for (const token of Object.keys(TOKEN_VARIABLES) as TokenName[]) {
    variables[TOKEN_VARIABLES[token]] = theme[token]
  }
  return variables
}

const THEMES: Record<ChartThemeId, ChartTheme> = {
  light: lightTheme,
  dark: darkTheme,
}

export function isChartThemeId(value: unknown): value is ChartThemeId {
  return value === 'light' || value === 'dark'
}

export function resolveTheme(id: ChartThemeId): ChartTheme {
  return THEMES[id]
}
