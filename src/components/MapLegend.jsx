import { useId } from 'react'
import { format, interpolateRgb, piecewise, quantize } from 'd3'
import './MapLegend.css'

const formatValue = format('~g')

export default function MapLegend({ ranges, colors, unit, noData, focusedRange, onRangeFocus }) {
  const gradientId = useId()
  const stops = quantize(piecewise(interpolateRgb, colors), 21)

  return (
    <div className="map-legend glass-panel" role="group" aria-label="Focus countries by value range">
      <p className="legend-unit">{unit}</p>
      <div className="legend-ranges">
        <svg className="legend-gradient" aria-hidden="true">
          <defs>
            <linearGradient id={gradientId}>
              {stops.map((color, i) => (
                <stop key={i} offset={i / (stops.length - 1)} stopColor={color} />
              ))}
            </linearGradient>
          </defs>
          <rect width="100%" height="100%" rx={8} fill={`url(#${gradientId})`} />
        </svg>
        {ranges.map(({ min, max }, i) => (
          <button
            key={i}
            type="button"
            className="legend-range"
            aria-label={`${formatValue(min)} to ${i === ranges.length - 1 ? '' : 'less than '}${formatValue(max)}`}
            aria-pressed={focusedRange === i}
            onClick={() => onRangeFocus(focusedRange === i ? null : i)}
          >
            <span className="legend-swatch" />
            <span>{formatValue(min)}–{formatValue(max)}</span>
          </button>
        ))}
      </div>
      <div className="legend-footer">
        <span className="legend-no-data">
          <span style={{ backgroundColor: noData }} />No data
        </span>
        <span>{focusedRange === null ? 'Click a range to focus' : 'Click again to clear'}</span>
      </div>
    </div>
  )
}
