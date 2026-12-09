import { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import WorldMap from './components/WorldMap.jsx'
import CountryTrend from './components/CountryTrend.jsx'
import CountryTooltip from './components/CountryTooltip.jsx'
import CompoundPercentiles from './components/CompoundPercentiles.jsx'
import MetricSidebar from './components/MetricSidebar.jsx'

const dataPath = `${import.meta.env.BASE_URL}data/`
const gamblingColors = d3.quantize(d3.interpolateRgb('#e5f5dd', '#26863b'), 5)
const tobaccoColors = gamblingColors.map(color => {
  const red = d3.hsl(color)
  red.h = 0
  return red.formatHex()
})
const compoundColors = gamblingColors.map(color => {
  const purple = d3.hsl(color)
  purple.h = 270
  return purple.formatHex()
})
const alcoholColors = ['#f7e473', '#f5bf36', '#de8f26', '#b04b2e', '#791c11', '#260e10']
  .map(color => saturate(d3.interpolateRgb(color, 'white')(0.25)))
const alcoholLightness = d3.quantize(d3.piecewise(d3.interpolateRgb, alcoholColors), 5)
  .map(color => d3.lab(color).l)

function saturate(color, lightness = d3.lab(color).l) {
  const adjusted = d3.hcl(color)
  adjusted.l = lightness
  adjusted.c *= 1.3
  while (!adjusted.displayable()) adjusted.c *= 0.95
  return adjusted.formatHex()
}

function matchAlcoholContrast(colors) {
  return colors.map((color, i) => saturate(color, alcoholLightness[i]))
}

const metrics = {
  alcohol: {
    name: 'Alcohol',
    colors: alcoholColors,
    unit: 'Liters of pure alcohol consumed per person per year',
    shortUnit: 'L/person',
  },
  smoking: {
    name: 'Tobacco',
    colors: matchAlcoholContrast(tobaccoColors),
    unit: 'Percent of people aged 15+ who smoke or use tobacco',
    shortUnit: '%',
  },
  gambling: {
    name: 'Gambling',
    colors: matchAlcoholContrast(gamblingColors),
    unit: 'Percentage of people who gamble (minimum estimate)',
    shortUnit: '%',
  },
  compound: {
    name: 'COMPOUND DEGENERACY',
    colors: matchAlcoholContrast(compoundColors),
    unit: 'Average percentile across available vices (minimum 2)',
    domain: [0, 100],
  },
}

export default function App() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [hoveredCountry, setHoveredCountry] = useState(null)
  const [focusedRange, setFocusedRange] = useState(null)
  const [indicator, setIndicator] = useState('alcohol')
  const sidebarRef = useRef(null)
  const mapNavigationRef = useRef(null)
  const metric = metrics[indicator]
  const year = 2020

  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal }

    Promise.all([
      d3.json(`${dataPath}world.geojson`, options),
      d3.csv(`${dataPath}country-vices.csv`, options, row => ({
        ...row,
        year: Number(row.year),
        value: row.value.trim() === '' ? null : Number(row.value),
      })),
      d3.csv(`${dataPath}country-compound.csv`, options, row => ({
        iso3: row.iso3,
        year: Number(row.year),
        alcohol_percentile: row.alcohol_percentile === '' ? null : Number(row.alcohol_percentile),
        smoking_percentile: row.smoking_percentile === '' ? null : Number(row.smoking_percentile),
        gambling_percentile: row.gambling_percentile === '' ? null : Number(row.gambling_percentile),
        compound_degeneracy: Number(row.compound_degeneracy),
        metric_count: Number(row.metric_count),
      })),
    ]).then(([world, observations, compoundScores]) => {
      if (!controller.signal.aborted) setData({ world, observations, compoundScores })
    }).catch(error => {
      if (!controller.signal.aborted) setError(error)
    })

    return () => controller.abort()
  }, [])

  const { values, trends } = useMemo(() => {
    if (indicator === 'compound') {
      return {
        values: new Map((data?.compoundScores ?? [])
          .filter(row => row.year === year && Number.isFinite(row.compound_degeneracy))
          .map(row => [row.iso3, row.compound_degeneracy])),
        trends: new Map(),
      }
    }

    const history = (data?.observations ?? [])
      .filter(row => row.indicator === indicator && row.year <= year && Number.isFinite(row.value))
    return {
      values: new Map(history.filter(row => row.year === year).map(row => [row.iso3, row.value])),
      trends: d3.group(history, row => row.iso3),
    }
  }, [data, indicator, year])

  const rangeIndex = useMemo(() => {
    const domain = metric.domain ?? d3.scaleLinear().domain([0, d3.max(values.values()) || 1]).nice(4).domain()
    return d3.scaleQuantize(domain, d3.range(5)).unknown(null)
  }, [metric, values])

  if (error) return <p role="alert">Unable to load map data.</p>
  if (!data) return null
  const compoundScore = indicator === 'compound' && hoveredCountry
    ? data.compoundScores.find(row => row.iso3 === hoveredCountry.iso3 && row.year === year)
    : null

  return (
    <>
      <WorldMap
        world={data.world}
        values={values}
        colors={metric.colors}
        rangeIndex={rangeIndex}
        hoveredCountry={hoveredCountry}
        onCountryHover={setHoveredCountry}
        focusedRange={focusedRange}
        onRangeFocus={setFocusedRange}
        label={`${metric.name} by country in ${year}`}
        unit={metric.unit}
        sidebarRef={sidebarRef}
        navigationRef={mapNavigationRef}
      />
      <MetricSidebar
        sidebarRef={sidebarRef}
        world={data.world}
        values={values}
        rangeIndex={rangeIndex}
        focusedRange={focusedRange}
        metrics={metrics}
        indicator={indicator}
        onCountrySelect={code => mapNavigationRef.current?.flyToCountry(code)}
        onIndicatorChange={next => {
          if (next === indicator) return
          setIndicator(next)
          setFocusedRange(null)
          setHoveredCountry(null)
        }}
      />
      {hoveredCountry && (indicator !== 'compound' || compoundScore) && (
        <CountryTooltip
          country={hoveredCountry.name}
          flagCode={hoveredCountry.flagCode}
          pointer={hoveredCountry.pointer}
          sidebarRef={sidebarRef}
        >
          {indicator === 'compound' ? (
            <CompoundPercentiles
              country={hoveredCountry.name}
              score={compoundScore}
              metrics={metrics}
            />
          ) : (
            <CountryTrend
              country={hoveredCountry.name}
              observations={trends.get(hoveredCountry.iso3) ?? []}
              metric={metric}
              year={year}
            />
          )}
        </CountryTooltip>
      )}
    </>
  )
}
