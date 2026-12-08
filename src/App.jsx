import { useEffect, useMemo, useState } from 'react'
import * as d3 from 'd3'
import WorldMap from './components/WorldMap.jsx'
import CountryTrend from './components/CountryTrend.jsx'

const dataPath = `${import.meta.env.BASE_URL}data/`
const gamblingColors = d3.quantize(d3.interpolateRgb('#e5f5dd', '#26863b'), 5)
const tobaccoColors = gamblingColors.map(color => {
  const red = d3.hsl(color)
  red.h = 0
  return red.formatHex()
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
}

export default function App() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [hoveredCountry, setHoveredCountry] = useState(null)
  const [focusedRange, setFocusedRange] = useState(null)
  const [indicator, setIndicator] = useState('alcohol')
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
    ]).then(([world, observations]) => {
      if (!controller.signal.aborted) setData({ world, observations })
    }).catch(error => {
      if (!controller.signal.aborted) setError(error)
    })

    return () => controller.abort()
  }, [])

  const { values, trends } = useMemo(() => {
    const history = (data?.observations ?? [])
      .filter(row => row.indicator === indicator && row.year <= year && Number.isFinite(row.value))
    return {
      values: new Map(history.filter(row => row.year === year).map(row => [row.iso3, row.value])),
      trends: d3.group(history, row => row.iso3),
    }
  }, [data, indicator, year])

  if (error) return <p role="alert">Unable to load map data.</p>
  if (!data) return null

  return (
    <>
      <WorldMap
        world={data.world}
        values={values}
        colors={metric.colors}
        hoveredCountry={hoveredCountry}
        onCountryHover={setHoveredCountry}
        focusedRange={focusedRange}
        onRangeFocus={setFocusedRange}
        label={`${metric.name} by country in ${year}`}
        unit={metric.unit}
      />
      <select
        className="metric-select"
        aria-label="Data metric"
        value={indicator}
        onChange={event => {
          setIndicator(event.target.value)
          setFocusedRange(null)
          setHoveredCountry(null)
        }}
      >
        {Object.entries(metrics).map(([key, metric]) => (
          <option key={key} value={key}>{metric.name}</option>
        ))}
      </select>
      {hoveredCountry && (
        <CountryTrend
          country={hoveredCountry.name}
          observations={trends.get(hoveredCountry.iso3) ?? []}
          metric={metric}
          year={year}
        />
      )}
    </>
  )
}
