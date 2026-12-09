import { useEffect, useMemo, useRef, useState } from 'react'
import { format } from 'd3'
import { getCountryInfo } from '../countryInfo.js'
import CountryFlag from './CountryFlag.jsx'
import './CountryRankings.css'

const formatValue = format('.4~g')
const formatCompound = format('.1f')

function formatMetricValue(value, metric) {
  return metric.shortUnit
    ? `${formatValue(value)}${metric.shortUnit === '%' ? '%' : ` ${metric.shortUnit}`}`
    : `${formatCompound(value)}/100`
}

function compareCountries(a, b, ascending) {
  return (ascending ? a.value - b.value : b.value - a.value) || a.name.localeCompare(b.name)
}

function RankingList({ title, countries, metric, onCountrySelect }) {
  return (
    <section className="ranking-section">
      <h2>{title}</h2>
      <ol>
        {countries.map(country => (
          <li key={country.code}>
            <button type="button" className="ranking-row country-link" onClick={() => onCountrySelect(country.code)}>
              <CountryFlag flagCode={country.flagCode} />
              <span>{country.name}</span>
              <span className="ranking-value">
                {formatMetricValue(country.value, metric)}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}

function CountryTable({ countries, metric, rangeIndex, focusedRange, onCountrySelect }) {
  const [query, setQuery] = useState('')
  const [ascending, setAscending] = useState(false)
  const scrollRef = useRef(null)
  const search = query.trim().toLowerCase()
  const rows = useMemo(() => countries
    .filter(country => focusedRange === null || rangeIndex(country.value) === focusedRange)
    .filter(country => country.name.toLowerCase().includes(search) || country.code.toLowerCase() === search)
    .sort((a, b) => compareCountries(a, b, ascending)), [countries, search, ascending, rangeIndex, focusedRange])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [rows])

  return (
    <section className="ranking-section ranking-table-section">
      {/* <h2>Country rankings</h2> */}
      <input
        type="search"
        className="ranking-search"
        aria-label="Search countries"
        placeholder="Search by country"
        value={query}
        onChange={event => setQuery(event.target.value)}
      />
      <table className="ranking-table" aria-label="Country rankings">
        <thead>
          <tr>
            <th scope="col">Country</th>
            <th scope="col" aria-sort={ascending ? 'ascending' : 'descending'}>
              <button type="button" onClick={() => setAscending(previous => !previous)}>
                Value {ascending ? '↑' : '↓'}
              </button>
            </th>
          </tr>
        </thead>
        <tbody className="ranking-table-scroll" ref={scrollRef}>
          {rows.map(country => (
            <tr key={country.code} className="ranking-table-row" onClick={() => onCountrySelect(country.code)}>
              <td>
                <button type="button" className="ranking-table-country country-link">
                  <CountryFlag flagCode={country.flagCode} />
                  {country.name}
                </button>
              </td>
              <td className="ranking-value">{formatMetricValue(country.value, metric)}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr><td colSpan={2} className="ranking-empty">No matching countries</td></tr>
          )}
        </tbody>
      </table>
    </section>
  )
}

export default function CountryRankings({ world, values, metric, rangeIndex, focusedRange, onCountrySelect }) {
  const { rows, top, bottom } = useMemo(() => {
    const countries = new Map()
    for (const { properties } of world.features) {
      const country = getCountryInfo(properties)
      const value = values.get(country.code)
      if (Number.isFinite(value) && properties.ADM0_A3 !== 'ATA') {
        countries.set(country.code, { ...country, value })
      }
    }

    const rows = [...countries.values()]
    return {
      rows,
      top: [...rows].sort((a, b) => compareCountries(a, b, false)).slice(0, 3),
      bottom: [...rows].sort((a, b) => compareCountries(a, b, true)).slice(0, 3),
    }
  }, [world, values])

  return (
    <div className="country-rankings">
      <RankingList title="Top 3" countries={top} metric={metric} onCountrySelect={onCountrySelect} />
      <RankingList title="Bottom 3" countries={bottom} metric={metric} onCountrySelect={onCountrySelect} />
      <CountryTable countries={rows} metric={metric} rangeIndex={rangeIndex} focusedRange={focusedRange} onCountrySelect={onCountrySelect} />
    </div>
  )
}
