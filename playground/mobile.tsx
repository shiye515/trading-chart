import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createSyntheticDatafeed, TradingChart } from '../src/index.js'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('missing #root element')

function MobilePlayground() {
  return (
    <main className="mobile-playground">
      <header className="mobile-playground__header">
        <strong>Mobile chart playground</strong>
        <a href="./">Desktop playground</a>
      </header>
      <p className="mobile-playground__intro">
        Test chart gestures in the chart, then scroll the page below it.
      </p>
      <section
        className="mobile-playground__chart"
        aria-label="Chart test area"
      >
        <TradingChart
          datafeed={createSyntheticDatafeed()}
          defaultInterval="5m"
        />
      </section>
      <section className="mobile-playground__scroll-area">
        <h2>Page scroll test</h2>
        <p>
          This content is outside the chart. Scroll here to verify that page
          navigation remains available while chart gestures stay local to the
          plot.
        </p>
        <p>Use this area on a phone or in a narrow device emulator.</p>
      </section>
    </main>
  )
}

createRoot(rootElement).render(
  <StrictMode>
    <MobilePlayground />
  </StrictMode>,
)
