import { useEffect, useRef } from 'react'
import { drawHoloBustPortrait, drawSepiaArchivalPortrait } from './pioneerPortraitDraw'

export function PioneerPortrait({ pioneer, era = '2046', accentColor = '#38bdf8' }) {
  const canvasRef = useRef(null)
  const isRetro2006 = era === '2006'

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !pioneer) return
    if (isRetro2006) {
      drawSepiaArchivalPortrait(canvas, pioneer)
    } else {
      drawHoloBustPortrait(canvas, pioneer, accentColor)
    }
  }, [pioneer, isRetro2006, accentColor])

  if (!pioneer) return null

  return (
    <figure
      className={`pioneer-card ${isRetro2006 ? 'pioneer-card--retro2006' : 'pioneer-card--holo2046'}`}
      data-testid="pioneer-portrait"
    >
      <div className="pioneer-card__media">
        <canvas
          ref={canvasRef}
          width={184}
          height={208}
          className="pioneer-card__canvas"
          role="img"
          aria-label={`Portrait de ${pioneer.name}, ${pioneer.role}`}
        />
      </div>
      <figcaption className="pioneer-card__info">
        <span className="pioneer-card__eyebrow">
          {isRetro2006 ? 'PIONNIER HISTORIQUE' : 'FIGURE CLÉ DE L’ARCHIVE 2046'}
        </span>
        <strong className="pioneer-card__name">{pioneer.name}</strong>
        <span className="pioneer-card__role">{pioneer.role}</span>
        {pioneer.institution && (
          <span className="pioneer-card__institution">{pioneer.institution}</span>
        )}
        <blockquote className="pioneer-card__quote">« {pioneer.quote} »</blockquote>
      </figcaption>
    </figure>
  )
}
