import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { TradingChart } from '../src/index.js'

function MinimalDemo() {
  return (
    <main className="demo-shell">
      <header className="demo-header">
        <a className="demo-header__back" href="./">
          ← All demos
        </a>
        <h1>Minimal chart</h1>
        <p className="demo-header__description">
          One component, no props, synthetic data included.
        </p>
        <a className="demo-header__pc" href="./pc/">
          Full playground
        </a>
      </header>
      <section className="demo-chart" aria-label="Minimal TradingChart demo">
        <TradingChart />
      </section>
      <p className="demo-callout">
        This is the smallest usable setup: give the chart a parent with a
        height, then render <code>&lt;TradingChart /&gt;</code>. It works
        offline.
      </p>
    </main>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('missing #root element')
createRoot(root).render(
  <StrictMode>
    <MinimalDemo />
  </StrictMode>,
)
