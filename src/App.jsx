import { useEffect, useMemo, useState } from 'react'
import * as d3 from 'd3'
import WorldMap from './components/WorldMap.jsx'

const dataPath = `${import.meta.env.BASE_URL}data/`
const alcoholColors = ['#f7e473', '#f5bf36', '#de8f26', '#b04b2e', '#791c11', '#260e10']

export default function App() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const indicator = 'alcohol'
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

  const values = useMemo(() => new Map(
    (data?.observations ?? [])
      .filter(row => row.indicator === indicator && row.year === year && Number.isFinite(row.value))
      .map(row => [row.iso3, row.value]),
  ), [data, indicator, year])

  if (error) return <p role="alert">Unable to load map data.</p>
  if (!data) return null

  return (
    <WorldMap
      world={data.world}
      values={values}
      colors={alcoholColors}
      label={`Alcohol consumption by country in ${year}`}
      unit="Liters of pure alcohol per person aged 15+"
    />
  )
}
