import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import MapLegend from './MapLegend.jsx'

const initialZoom = 1.3
const noData = '#dedede'

export default function WorldMap({ world, values, colors, label, unit, hoveredCountry, onCountryHover, focusedRange, onRangeFocus }) {
  const svgRef = useRef(null)
  const mapRef = useRef(null)
  const [size, setSize] = useState(null)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width > 0 && height > 0) {
        setSize(previous => previous?.width === width && previous?.height === height
          ? previous : { width, height })
      }
    })
    observer.observe(svgRef.current)
    return () => observer.disconnect()
  }, [])

  const layout = useMemo(() => {
    if (!size) return null
    const { width, height } = size
    const countries = world.features.filter(({ properties }) => properties.ADM0_A3 !== 'ATA')
    const projection = d3.geoMercator().scale(1).translate([0, 0])
    const path = d3.geoPath(projection)
    const [[, north], [, south]] = path.bounds({ type: 'FeatureCollection', features: countries })

    const scale = Math.max(width / (4 * Math.PI), Math.min(width / (2 * Math.PI), (height - 24) / (south - north)))
    const worldWidth = scale * 2 * Math.PI
    const worldHeight = (south - north) * scale
    projection.scale(scale).translate([worldWidth / 2, -north * scale])

    const shapes = countries.map(country => {
      const { properties } = country
      return {
        id: properties.ADM0_A3,
        code: properties.ISO_A3 === '-99' ? properties.ADM0_A3 : properties.ISO_A3,
        name: properties.NAME_EN || properties.NAME,
        path: path(country),
      }
    })

    return { worldWidth, worldHeight, shapes }
  }, [world, size])

  const color = useMemo(() => {
    const domain = d3.scaleLinear().domain([0, d3.max(values.values()) || 1]).nice(4).domain()
    const swatches = d3.quantize(d3.piecewise(d3.interpolateRgb, colors), 5)
    return d3.scaleQuantize(domain, swatches).unknown(noData)
  }, [values, colors])
  const ranges = color.range().map(swatch => {
    const [min, max] = color.invertExtent(swatch)
    return { min, max, color: swatch }
  })
  const focusedColor = ranges[focusedRange]?.color
  const hoveredFill = hoveredCountry ? d3.interpolateRgb(color(values.get(hoveredCountry.iso3)), 'white')(0.3) : null

  function focusRange(range) {
    const nextColor = ranges[range]?.color
    if (hoveredCountry && nextColor && color(values.get(hoveredCountry.iso3)) !== nextColor) {
      onCountryHover(null)
    }
    onRangeFocus(range)
  }

  useLayoutEffect(() => {
    if (!layout) return
    const { width, height } = size
    const { worldWidth, worldHeight } = layout
    const svg = d3.select(svgRef.current)
    const map = d3.select(mapRef.current)

    const zoom = d3.zoom().scaleExtent([1, 8])
      .translateExtent([[-Infinity, -4], [Infinity, worldHeight + 4]])
      .on('zoom', ({ transform }) => {
        const period = worldWidth * transform.k
        const x = ((transform.x % period) + period) % period
        map.attr('transform', `translate(${x},${transform.y}) scale(${transform.k})`)
      })

    svg.call(zoom).call(zoom.transform, d3.zoomIdentity
      .translate((width - worldWidth * initialZoom) / 2, (height - worldHeight * initialZoom) / 2)
      .scale(initialZoom))

    return () => svg.on('.zoom', null)
  }, [layout, size])

  return (
    <div className="map-container">
      <svg
        ref={svgRef}
        className="world-map"
        viewBox={size ? `0 0 ${size.width} ${size.height}` : undefined}
        role="img"
        aria-label={label}
      >
        {layout && (
          <g ref={mapRef} stroke="white" strokeWidth={0.5}>
            {[-1, 0, 1].map(copy => (
              <g key={copy} transform={`translate(${copy * layout.worldWidth},0)`}>
                {layout.shapes.map(shape => {
                  const fill = color(values.get(shape.code))
                  const selectable = !focusedColor || fill === focusedColor
                  return (
                    <path
                      key={shape.id}
                      d={shape.path}
                      fill={selectable && hoveredCountry?.iso3 === shape.code ? hoveredFill : fill}
                      opacity={selectable ? 1 : 0.2}
                      pointerEvents={selectable ? 'visiblePainted' : 'none'}
                      vectorEffect="non-scaling-stroke"
                      onPointerEnter={selectable ? () => onCountryHover({ iso3: shape.code, name: shape.name }) : undefined}
                      onPointerLeave={() => onCountryHover(null)}
                    >
                      <title>{shape.name}</title>
                    </path>
                  )
                })}
              </g>
            ))}
          </g>
        )}
      </svg>
      {layout && (
        <MapLegend ranges={ranges} unit={unit} noData={noData} focusedRange={focusedRange} onRangeFocus={focusRange} />
      )}
    </div>
  )
}
