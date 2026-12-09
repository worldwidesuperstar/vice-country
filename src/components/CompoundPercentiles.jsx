import { format, scaleLinear } from 'd3'
import { noDataColor } from '../mapColors.js'

const width = 294
const barLeft = 60
const barWidth = 182
const barHeight = 14
const x = scaleLinear().domain([0, 100]).range([0, barWidth]).clamp(true)
const formatScore = format('.1f')
const ordinalRules = new Intl.PluralRules('en-US', { type: 'ordinal' })
const ordinalSuffix = { one: 'st', two: 'nd', few: 'rd', other: 'th' }

function formatPercentile(value) {
  const rounded = Math.round(value)
  return `${rounded}${ordinalSuffix[ordinalRules.select(rounded)]}`
}

export default function CompoundPercentiles({ country, score, metrics }) {
  const rows = ['alcohol', 'smoking', 'gambling'].map(key => ({
    label: metrics[key].name,
    value: score[`${key}_percentile`],
    color: metrics[key].colors[Math.floor((metrics[key].colors.length - 1) / 2)],
  }))

  return (
    <>
      <div>Compound degeneracy: <b>{formatScore(score.compound_degeneracy)}</b> <small>(avg. percentile)</small></div>
      <svg viewBox={`0 0 ${width} 108`} role="img" aria-label={`2020 individual percentiles for ${country}: ${rows.map(row => `${row.label} ${row.value == null ? 'no data' : formatPercentile(row.value)}`).join(', ')}`}>
        {[0, 50, 100].map(tick => (
          <text key={tick} x={barLeft + x(tick)} y={11} textAnchor="middle">{tick}</text>
        ))}
        {rows.map(({ label, value, color }, i) => {
          const y = 21 + i * 28
          const missing = value == null
          return (
            <g key={label}>
              <text x={0} y={y + barHeight / 2} dominantBaseline="middle">{label}</text>
              <rect x={barLeft} y={y} width={barWidth} height={barHeight} rx={4} fill="rgba(40, 40, 40, 0.08)" />
              <rect x={barLeft} y={y} width={missing ? barWidth : x(value)} height={barHeight} rx={4} fill={missing ? noDataColor : color} />
              <text x={barLeft + barWidth + 8} y={y + barHeight / 2} dominantBaseline="middle">{missing ? 'No data' : formatPercentile(value)}</text>
            </g>
          )
        })}
      </svg>
    </>
  )
}
