import { useLayoutEffect, useRef } from 'react'
import * as d3 from 'd3'
import 'flag-icons/css/flag-icons.min.css'
import './CountryTrend.css'

const width = 294
const height = 146
const left = 42
const right = width - 22
const top = 12
const bottom = height - 24

function positionTooltip(panel, pointer, sidebar) {
  const margin = 12
  const gap = 14
  const minX = Math.max(margin, (sidebar?.getBoundingClientRect().right ?? 0) + margin)
  const availableWidth = window.innerWidth - margin - minX
  panel.style.maxWidth = `${Math.max(0, availableWidth)}px`
  panel.style.visibility = availableWidth < 120 ? 'hidden' : 'visible'
  if (availableWidth < 120) return

  const { width, height } = panel.getBoundingClientRect()
  const maxX = Math.max(minX, window.innerWidth - margin - width)
  const maxY = Math.max(margin, window.innerHeight - margin - height)
  const obstacles = [
    document.querySelector('.map-zoom-controls'),
    document.querySelector('.map-legend'),
    sidebar?.querySelector('.sidebar-toggle'),
  ].filter(Boolean).map(element => element.getBoundingClientRect())
  obstacles.push({ left: pointer.x - 4, right: pointer.x + 4, top: pointer.y - 4, bottom: pointer.y + 4 })

  const candidates = [
    [pointer.x + gap, pointer.y + gap],
    [pointer.x - width - gap, pointer.y + gap],
    [pointer.x + gap, pointer.y - height - gap],
    [pointer.x - width - gap, pointer.y - height - gap],
  ].map(([rawX, rawY]) => {
    const x = Math.max(minX, Math.min(maxX, rawX))
    const y = Math.max(margin, Math.min(maxY, rawY))
    const overlap = obstacles.reduce((area, rect) => area +
      Math.max(0, Math.min(x + width, rect.right + 6) - Math.max(x, rect.left - 6)) *
      Math.max(0, Math.min(y + height, rect.bottom + 6) - Math.max(y, rect.top - 6)), 0)
    return { x, y, score: overlap * 1000 + Math.abs(x - rawX) + Math.abs(y - rawY) }
  })
  const best = candidates.reduce((a, b) => b.score < a.score ? b : a)
  panel.style.transform = `translate(${best.x}px, ${best.y}px)`
}

export default function CountryTrend({ country, flagCode, observations, metric, year, pointer, sidebarRef }) {
  const tooltipRef = useRef(null)

  useLayoutEffect(() => {
    const panel = tooltipRef.current
    let latest = pointer
    let frame = null

    function update() {
      frame = null
      positionTooltip(panel, latest, sidebarRef.current)
    }

    function schedule() {
      if (frame === null) frame = requestAnimationFrame(update)
    }

    function track(event) {
      latest = { x: event.clientX, y: event.clientY }
      schedule()
    }

    update()
    window.addEventListener('pointermove', track, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      if (frame !== null) cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', track)
      window.removeEventListener('resize', schedule)
    }
  }, [pointer, country, observations, metric, year, sidebarRef])

  const points = [...observations].sort((a, b) => a.year - b.year)
  const firstYear = points[0]?.year ?? year
  const x = d3.scaleLinear().domain([Math.min(firstYear, year - 1), year]).range([left, right])
  const [min = 0, max = 1] = d3.extent(points, point => point.value)
  const padding = (max - min) * 0.08 || Math.abs(max) * 0.1 || 0.1
  const y = d3.scaleLinear().domain([Math.max(0, min - padding), max + padding]).nice(4).range([bottom, top])
  const formatTick = y.tickFormat(4, '~f')
  const years = [...new Set([firstYear, ...x.ticks(4).filter(tick => Number.isInteger(tick) && tick > firstYear && tick < year), year])]
  const line = d3.line().x(point => x(point.year)).y(point => y(point.value))
  const color = metric.colors.at(-1)

  return (
    <section ref={tooltipRef} className="country-trend glass-panel">
      <strong>
        <span className={`country-flag fi${flagCode ? ` fi-${flagCode}` : ''}`} aria-hidden="true" />
        {country}
      </strong>
      <small>{metric.unit}</small>
      {points.length > 0 ? (
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${metric.name} trend for ${country}, ${firstYear} to ${year}`}>
          {y.ticks(4).map(tick => (
            <g key={tick} transform={`translate(0,${y(tick)})`}>
              <line x1={left} x2={right} stroke="#ddd" />
              <text x={left - 5} y="3" textAnchor="end">{formatTick(tick)}</text>
            </g>
          ))}
          {years.map(tick => (
            <text key={tick} x={x(tick)} y={bottom + 15} textAnchor="middle">{tick}</text>
          ))}
          <path d={line(points)} fill="none" stroke={color} strokeWidth={2} />
          {points.map(point => (
            <circle key={point.year} cx={x(point.year)} cy={y(point.value)} r={2.5} fill={color} />
          ))}
        </svg>
      ) : <p>No historical data available.</p>}
    </section>
  )
}
