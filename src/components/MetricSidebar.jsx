import { useState } from 'react'
import CountryRankings from './CountryRankings.jsx'
import './MetricSidebar.css'

const viceIcons = {
  alcohol: 'M10 3h4v5l2 3v9a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-9l2-3z M8 13h8 M8 17h8',
  smoking: 'M3 15h18v4H3z M8 15v4 M17 12c0-2 3-2 3-4s-2-2-2-4 M14 12c0-2 2-2 2-4',
  gambling: 'M12 2v20 M17 6H9a3 3 0 0 0 0 6h6a3 3 0 0 1 0 6H7',
}

export default function MetricSidebar({ metrics, indicator, onIndicatorChange, sidebarRef, world, values, rangeIndex, focusedRange, onCountrySelect }) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <aside ref={sidebarRef} className={`metric-sidebar glass-panel${collapsed ? ' collapsed' : ''}`}>
      <div className="sidebar-heading">
        <h1 aria-hidden={collapsed}>Vice Country</h1>
        <button
          type="button"
          className="sidebar-toggle"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          aria-controls="vice-options"
          onClick={() => setCollapsed(previous => !previous)}
        >
          <svg className="sidebar-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 6 9 12 15 18" />
          </svg>
        </button>
      </div>
      <div id="vice-options" className="vice-options" inert={collapsed} aria-hidden={collapsed}>
        {Object.entries(metrics).map(([key, metric]) => (
          <button
            key={key}
            type="button"
            className="vice-button"
            aria-pressed={indicator === key}
            onClick={() => onIndicatorChange(key)}
          >
            {key === 'compound' ? (
              <span className="vice-icon compound-icon" aria-hidden="true">😈</span>
            ) : (
              <svg className="vice-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={viceIcons[key]} />
              </svg>
            )}
            {metric.name}
          </button>
        ))}
        <CountryRankings world={world} values={values} metric={metrics[indicator]} rangeIndex={rangeIndex} focusedRange={focusedRange} onCountrySelect={onCountrySelect} />
      </div>
    </aside>
  )
}
