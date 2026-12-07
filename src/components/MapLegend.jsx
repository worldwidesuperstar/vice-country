import { useId, useLayoutEffect, useRef } from 'react'
import * as d3 from 'd3'

export default function MapLegend({ axis, colors, unit, noData, y }) {
  const axisRef = useRef(null)
  const gradientId = useId()

  useLayoutEffect(() => {
    d3.select(axisRef.current).call(d3.axisBottom(axis).ticks(4))
  }, [axis])

  return (
    <>
      <defs>
        <linearGradient id={gradientId}>
          {colors.map((color, i) => (
            <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />
          ))}
        </linearGradient>
      </defs>
      <g transform={`translate(24,${y})`} fontFamily="sans-serif" fontSize={11}>
        <text y={-7}>{unit}</text>
        <rect width={180} height={10} fill={`url(#${gradientId})`} />
        <g ref={axisRef} transform="translate(0,10)" />
        <rect x={208} width={10} height={10} fill={noData} />
        <text x={224} y={9}>No data</text>
      </g>
    </>
  )
}
