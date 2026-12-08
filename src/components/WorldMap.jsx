import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import MapLegend from './MapLegend.jsx'
import MapZoomControls from './MapZoomControls.jsx'

const initialZoom = 1.3
const minZoom = 1
const maxZoom = 8
const noData = '#dedede'
const inertiaDuration = 220
const maxInertiaDistance = 80

export default function WorldMap({ world, values, colors, domain, label, unit, hoveredCountry, onCountryHover, focusedRange, onRangeFocus, sidebarRef }) {
  const svgRef = useRef(null)
  const mapRef = useRef(null)
  const zoomRef = useRef(null)
  const zoomTargetRef = useRef(null)
  const navigatingRef = useRef(false)
  const [size, setSize] = useState(null)
  const [zoomLimits, setZoomLimits] = useState({ min: false, max: false })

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
        flagCode: [properties.ISO_A2, properties.ISO_A2_EH].find(code => /^[A-Z]{2}$/.test(code))?.toLowerCase(),
        path: path(country),
      }
    })

    return { worldWidth, worldHeight, shapes }
  }, [world, size])

  const color = useMemo(() => {
    const valueDomain = domain ?? d3.scaleLinear().domain([0, d3.max(values.values()) || 1]).nice(4).domain()
    return d3.scaleSequential(d3.piecewise(d3.interpolateRgb, colors))
      .domain(valueDomain).clamp(true).unknown(noData)
  }, [values, colors, domain])
  const rangeIndex = d3.scaleQuantize(color.domain(), d3.range(5)).unknown(null)
  const ranges = rangeIndex.range().map(i => {
    const [min, max] = rangeIndex.invertExtent(i)
    return { min, max }
  })
  const hoveredFill = hoveredCountry ? d3.interpolateRgb(color(values.get(hoveredCountry.iso3)), 'white')(0.3) : null

  function focusRange(range) {
    if (hoveredCountry && range !== null && rangeIndex(values.get(hoveredCountry.iso3)) !== range) {
      onCountryHover(null)
    }
    onRangeFocus(range)
  }

  function hoverShape(event, shape) {
    if (navigatingRef.current || hoveredCountry?.iso3 === shape.code) return
    onCountryHover({
      iso3: shape.code,
      name: shape.name,
      flagCode: shape.flagCode,
      pointer: { x: event.clientX, y: event.clientY },
    })
  }

  function changeZoom(factor) {
    const zoom = zoomRef.current
    if (!zoom) return
    const current = zoomTargetRef.current ?? d3.zoomTransform(svgRef.current).k
    const target = Math.max(minZoom, Math.min(maxZoom, current * factor))
    const svg = d3.select(svgRef.current).interrupt()
    const sidebarWidth = Math.max(0, sidebarRef.current?.getBoundingClientRect().right ?? 0)
    const center = [(size.width + sidebarWidth) / 2, size.height / 2]

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      svg.call(zoom.scaleTo, target, center)
    } else {
      zoomTargetRef.current = target
      svg.transition().duration(240).ease(d3.easeCubicOut)
        .call(zoom.scaleTo, target, center)
        .on('end.controls interrupt.controls cancel.controls', () => { zoomTargetRef.current = null })
    }
  }

  useLayoutEffect(() => {
    if (!layout) return
    const { width, height } = size
    const { worldWidth, worldHeight } = layout
    const svg = d3.select(svgRef.current)
    const map = d3.select(mapRef.current)
    let dragSamples = []
    let previousLimits = null

    function recordDrag(transform) {
      const time = performance.now()
      dragSamples = dragSamples.filter(sample => time - sample.time <= 120)
      dragSamples.push({ x: transform.x, y: transform.y, time })
    }

    const zoom = d3.zoom().scaleExtent([minZoom, maxZoom])
      .translateExtent([[-Infinity, -4], [Infinity, worldHeight + 4]])
      .interpolate((a, b) => a[2] === b[2] ? d3.interpolateArray(a, b) : d3.interpolateZoom(a, b))
      .on('start', ({ sourceEvent, transform }) => {
        dragSamples = []
        if (sourceEvent?.type === 'mousedown' ||
            (sourceEvent?.type === 'touchstart' && sourceEvent.touches.length === 1)) {
          recordDrag(transform)
        }
      })
      .on('zoom', ({ sourceEvent, transform }) => {
        if (!navigatingRef.current) {
          navigatingRef.current = true
          onCountryHover(null)
        }
        const limits = { min: transform.k <= minZoom + 0.000001, max: transform.k >= maxZoom - 0.000001 }
        if (limits.min !== previousLimits?.min || limits.max !== previousLimits?.max) {
          previousLimits = limits
          setZoomLimits(limits)
        }
        if (dragSamples.length) {
          if (sourceEvent?.type === 'mousemove' ||
              (sourceEvent?.type === 'touchmove' && sourceEvent.touches.length === 1)) {
            recordDrag(transform)
          } else {
            dragSamples = []
          }
        }
        const period = worldWidth * transform.k
        const x = ((transform.x % period) + period) % period
        map.attr('transform', `translate(${x},${transform.y}) scale(${transform.k})`)
      })
      .on('end', ({ sourceEvent, transform }) => {
        navigatingRef.current = false
        const first = dragSamples[0]
        const last = dragSamples.at(-1)
        dragSamples = []
        if (sourceEvent?.type !== 'mouseup' && sourceEvent?.type !== 'touchend') return
        const now = performance.now()
        if (!first || first === last || now - last.time > 85 ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

        const elapsed = Math.max(16, now - first.time)
        const dx = last.x - first.x
        const dy = last.y - first.y
        const distance = Math.hypot(dx, dy)
        const glide = Math.min(maxInertiaDistance, distance * 0.65, distance / elapsed * inertiaDuration / 2)
        if (glide < 4) return
        const factor = glide / distance / transform.k

        svg.transition().duration(inertiaDuration).ease(d3.easeQuadOut)
          .call(zoom.translateBy, dx * factor, dy * factor)
      })

    zoomRef.current = zoom
    svg.call(zoom).call(zoom.transform, d3.zoomIdentity
      .translate((width - worldWidth * initialZoom) / 2, (height - worldHeight * initialZoom) / 2)
      .scale(initialZoom))

    return () => {
      svg.interrupt().on('.zoom', null)
      zoomRef.current = null
      zoomTargetRef.current = null
    }
  }, [layout, size, onCountryHover])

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
          <g ref={mapRef} className="world-map-content" stroke="white" strokeWidth={0.5}>
            {[-1, 0, 1].map(copy => (
              <g key={copy} transform={`translate(${copy * layout.worldWidth},0)`}>
                {layout.shapes.map(shape => {
                  const value = values.get(shape.code)
                  const fill = color(value)
                  const inRange = focusedRange === null || rangeIndex(value) === focusedRange
                  const selectable = value != null && inRange
                  return (
                    <path
                      key={shape.id}
                      d={shape.path}
                      fill={selectable && hoveredCountry?.iso3 === shape.code ? hoveredFill : fill}
                      opacity={inRange ? 1 : 0.2}
                      pointerEvents={selectable ? 'visiblePainted' : 'none'}
                      vectorEffect="non-scaling-stroke"
                      aria-label={shape.name}
                      onPointerEnter={selectable ? event => hoverShape(event, shape) : undefined}
                      onPointerMove={selectable ? event => hoverShape(event, shape) : undefined}
                      onPointerLeave={() => onCountryHover(null)}
                    />
                  )
                })}
              </g>
            ))}
          </g>
        )}
      </svg>
      {layout && (
        <>
          <MapZoomControls onZoom={changeZoom} atMin={zoomLimits.min} atMax={zoomLimits.max} />
          <MapLegend ranges={ranges} colors={colors} unit={unit} noData={noData} focusedRange={focusedRange} onRangeFocus={focusRange} />
        </>
      )}
    </div>
  )
}
