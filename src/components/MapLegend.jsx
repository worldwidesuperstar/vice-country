import { format } from 'd3'
import './MapLegend.css'

const formatValue = format('~g')

export default function MapLegend({ ranges, unit, noData, focusedRange, onRangeFocus }) {

  return (
    <div className="map-legend" role="group" aria-label="Focus countries by value range">
      <p className="legend-unit">{unit}</p>
      <div className="legend-ranges">
        {ranges.map(({ min, max, color }, i) => (
          <button
            key={i}
            type="button"
            className="legend-range"
            aria-label={`${formatValue(min)} to ${i === ranges.length - 1 ? '' : 'less than '}${formatValue(max)}`}
            aria-pressed={focusedRange === i}
            onClick={() => onRangeFocus(focusedRange === i ? null : i)}
          >
            <span className="legend-swatch" style={{ backgroundColor: color }} />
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
