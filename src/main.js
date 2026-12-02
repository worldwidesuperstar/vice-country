import * as d3 from 'd3'

const dataPath = `${import.meta.env.BASE_URL}data/`
const [world, alcohol] = await Promise.all([
  // Country boundaries: Natural Earth, 1:50m, v5.1.2.
  d3.json(`${dataPath}world.geojson`),
  d3.csv(`${dataPath}country-vices.csv`, row =>
    row.indicator === 'alcohol' && row.year === '2020' && row.value.trim() !== ''
      ? { iso3: row.iso3, value: Number(row.value) }
      : null),
])

const svg = d3.select('svg')
const countries = world.features.filter(({ properties }) => properties.ADM0_A3 !== 'ATA')
const values = new Map(alcohol.map(({ iso3, value }) => [iso3, value]))
const colors = ['#f7e473', '#f5bf36', '#de8f26', '#b04b2e', '#791c11', '#260e10']
const noData = '#dedede'
const axis = d3.scaleLinear([0, d3.max(values.values())], [0, 180]).nice(4)
const color = d3.scaleSequential(axis.domain(), d3.piecewise(d3.interpolateRgb, colors))
  .unknown(noData)
const projection = d3.geoNaturalEarth1()
  .fitExtent([[12, 8], [948, 445]], { type: 'FeatureCollection', features: countries })

svg.append('g').attr('stroke', 'white').attr('stroke-width', 0.5)
  .selectAll('path').data(countries).join('path')
  .attr('d', d3.geoPath(projection))
  .attr('fill', ({ properties }) => {
    const code = properties.ISO_A3 === '-99' ? properties.ADM0_A3 : properties.ISO_A3
    return color(values.get(code))
  })
  .append('title').text(({ properties }) => properties.NAME_EN || properties.NAME)

svg.append('defs').append('linearGradient').attr('id', 'alcohol-gradient')
  .selectAll('stop').data(colors).join('stop')
  .attr('offset', (_, i) => i / (colors.length - 1))
  .attr('stop-color', color => color)

const legend = svg.append('g').attr('transform', 'translate(24,478)')
  .attr('font-family', 'sans-serif').attr('font-size', 11)

legend.append('text').attr('y', -7).text('Liters of pure alcohol per person aged 15+')
legend.append('rect').attr('width', 180).attr('height', 10).attr('fill', 'url(#alcohol-gradient)')
legend.append('g').attr('transform', 'translate(0,10)').call(d3.axisBottom(axis).ticks(4))
legend.append('rect').attr('x', 208).attr('width', 10).attr('height', 10).attr('fill', noData)
legend.append('text').attr('x', 224).attr('y', 9).text('No data')
