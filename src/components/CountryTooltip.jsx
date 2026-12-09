import { useLayoutEffect, useRef } from 'react'
import CountryFlag from './CountryFlag.jsx'
import './CountryTrend.css'

function positionTooltip(panel, pointer, sidebar) {
  const margin = 12
  const gap = 14
  const minX = Math.max(margin, (sidebar?.getBoundingClientRect().right ?? 0) + margin)
  const availableWidth = window.innerWidth - margin - minX
  panel.style.maxWidth = `${Math.max(0, availableWidth)}px`
  panel.style.visibility = availableWidth < 120 ? 'hidden' : 'visible'
  if (availableWidth < 120) return

  const { width, height } = panel.getBoundingClientRect()
  const maxX = Math.max(minX, window.innerWidth - margin - width)
  const maxY = Math.max(margin, window.innerHeight - margin - height)
  const obstacles = [
    document.querySelector('.map-zoom-controls'),
    document.querySelector('.map-legend'),
    sidebar?.querySelector('.sidebar-toggle'),
  ].filter(Boolean).map(element => element.getBoundingClientRect())
  obstacles.push({ left: pointer.x - 4, right: pointer.x + 4, top: pointer.y - 4, bottom: pointer.y + 4 })

  const candidates = [
    [pointer.x + gap, pointer.y + gap],
    [pointer.x - width - gap, pointer.y + gap],
    [pointer.x + gap, pointer.y - height - gap],
    [pointer.x - width - gap, pointer.y - height - gap],
  ].map(([rawX, rawY]) => {
    const x = Math.max(minX, Math.min(maxX, rawX))
    const y = Math.max(margin, Math.min(maxY, rawY))
    const overlap = obstacles.reduce((area, rect) => area +
      Math.max(0, Math.min(x + width, rect.right + 6) - Math.max(x, rect.left - 6)) *
      Math.max(0, Math.min(y + height, rect.bottom + 6) - Math.max(y, rect.top - 6)), 0)
    return { x, y, score: overlap * 1000 + Math.abs(x - rawX) + Math.abs(y - rawY) }
  })
  const best = candidates.reduce((a, b) => b.score < a.score ? b : a)
  panel.style.transform = `translate(${best.x}px, ${best.y}px)`
}

export default function CountryTooltip({ country, flagCode, pointer, sidebarRef, children }) {
  const tooltipRef = useRef(null)

  useLayoutEffect(() => {
    const panel = tooltipRef.current
    let latest = pointer
    let frame = null

    function update() {
      frame = null
      positionTooltip(panel, latest, sidebarRef.current)
    }

    function schedule() {
      if (frame === null) frame = requestAnimationFrame(update)
    }

    function track(event) {
      latest = { x: event.clientX, y: event.clientY }
      schedule()
    }

    update()
    window.addEventListener('pointermove', track, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      if (frame !== null) cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', track)
      window.removeEventListener('resize', schedule)
    }
  }, [pointer, country, children, sidebarRef])

  return (
    <section ref={tooltipRef} className="country-trend glass-panel">
      <strong>
        <CountryFlag flagCode={flagCode} />
        {country}
      </strong>
      {children}
    </section>
  )
}
