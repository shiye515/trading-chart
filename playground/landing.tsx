import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

const demos = [
  {
    title: 'Getting started',
    description: 'Mount the chart with its built-in offline synthetic data.',
    feature: 'getting-started',
    doc: 'getting-started.md',
  },
  {
    title: 'Chart API',
    description:
      'Explore chart props, controlled state, interval and callbacks.',
    feature: 'chart-api',
    doc: 'chart-api.md',
  },
  {
    title: 'Chart configuration',
    description: 'Switch price styles, sessions, timezones and event marks.',
    feature: 'chart-configuration',
    doc: 'chart-configuration.md',
  },
  {
    title: 'Datafeeds and symbols',
    description: 'Use a live-style feed with symbol search and stream updates.',
    feature: 'datafeeds',
    doc: 'datafeeds.md',
  },
  {
    title: 'Indicators',
    description: 'Start with active studies, then add and edit indicators.',
    feature: 'indicators',
    doc: 'indicators.md',
  },
  {
    title: 'Drawing tools',
    description: 'Draw, select and edit chart annotations and patterns.',
    feature: 'drawing-tools',
    doc: 'drawing-tools.md',
  },
  {
    title: 'Measurement tools',
    description: 'Measure price and time ranges and inspect position tools.',
    feature: 'measurement-tools',
    doc: 'measurement-tools.md',
  },
  {
    title: 'Chart interactions',
    description: 'Try scales, alerts, replay, navigation and chart dialogs.',
    feature: 'interactions',
    doc: 'interactions.md',
  },
  {
    title: 'Layouts and export',
    description: 'Save and load layouts, snapshots and chart data exports.',
    feature: 'layouts-and-export',
    doc: 'layouts-and-export.md',
  },
  {
    title: 'Multi-chart grids',
    description: 'Compare panels and try synchronized chart interactions.',
    feature: 'multi-chart',
    doc: 'multi-chart.md',
  },
]

function Landing() {
  return (
    <main className="landing">
      <p className="landing__eyebrow">TradingChart · Live demos</p>
      <h1>Try each chart feature in your browser.</h1>
      <p className="landing__intro">
        Every demo is interactive and runs locally in your browser. No account,
        API key or market-data connection is needed. Choose a focused feature
        below, open the minimal chart, or explore the full desktop playground.
      </p>
      <nav className="landing__actions" aria-label="Main demos">
        <a className="landing__button" href="./minimal.html">
          Open minimal demo
        </a>
        <a className="landing__button landing__button--secondary" href="./pc/">
          Open full PC playground
        </a>
        <a
          className="landing__button landing__button--secondary"
          href="./mobile.html"
        >
          Open mobile demo
        </a>
      </nav>
      <h2>Feature demos</h2>
      <section className="demo-grid" aria-label="Feature demos">
        {demos.map((demo, index) => (
          <article className="demo-card" key={demo.feature}>
            <span className="demo-card__number">
              DEMO {String(index + 1).padStart(2, '0')}
            </span>
            <h3>{demo.title}</h3>
            <p>{demo.description}</p>
            <a
              className="demo-card__link"
              href={`./feature.html?feature=${demo.feature}`}
            >
              Open demo
            </a>
            <a
              className="demo-card__link"
              href={`https://github.com/shiye515/trading-chart/blob/main/docs/${demo.doc}`}
            >
              Read documentation
            </a>
          </article>
        ))}
      </section>
    </main>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('missing #root element')
createRoot(root).render(
  <StrictMode>
    <Landing />
  </StrictMode>,
)
