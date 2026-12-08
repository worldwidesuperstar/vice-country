import './MapZoomControls.css'

export default function MapZoomControls({ onZoom, atMin, atMax }) {
  return (
    <div className="map-zoom-controls glass-panel" role="group" aria-label="Map zoom">
      <button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => onZoom(2)} disabled={atMax}>
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          <path d="M5 12h14M12 5v14" />
        </svg>
      </button>
      <button type="button" aria-label="Zoom out" title="Zoom out" onClick={() => onZoom(0.5)} disabled={atMin}>
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          <path d="M5 12h14" />
        </svg>
      </button>
    </div>
  )
}
