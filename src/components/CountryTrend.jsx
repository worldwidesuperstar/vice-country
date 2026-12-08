import * as d3 from 'd3'
import './CountryTrend.css'

const width = 294
const height = 146
const left = 42
const right = width - 22
const top = 12
const bottom = height - 24

export default function CountryTrend({ country, observations, metric, year }) {
  const points = [...observations].sort((a, b) => a.year - b.year)
  const firstYear = points[0]?.year ?? year
  const current = points.find(point => point.year === year)
  const x = d3.scaleLinear().domain([Math.min(firstYear, year - 1), year]).range([left, right])
  const [min = 0, max = 1] = d3.extent(points, point => point.value)
  const padding = (max - min) * 0.08 || Math.abs(max) * 0.1 || 0.1
  const y = d3.scaleLinear().domain([Math.max(0, min - padding), max + padding]).nice(4).range([bottom, top])
  const formatTick = y.tickFormat(4, '~f')
  const years = [...new Set([firstYear, ...x.ticks(4).filter(tick => Number.isInteger(tick) && tick > firstYear && tick < year), year])]
  const line = d3.line().x(point => x(point.year)).y(point => y(point.value))
  const color = metric.colors.at(-1)
  const valueLabel = current ? `${d3.format('.3~g')(current.value)}${metric.shortUnit === '%' ? '%' : ` ${metric.shortUnit}`}` : 'No data'

  return (
    <section className="country-trend glass-panel">
      <strong>{country}</strong>
      <div>{metric.name} · {year}: {valueLabel}</div>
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
