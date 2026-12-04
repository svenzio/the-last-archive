// Rendu Canvas 2D 100 % offline des portraits de pionniers (sépia archive 2006 vs buste holographique 2046)
const PORTRAIT_PROFILES = {
  // 2006 — Vrais pionniers historiques
  shugart: {
    hair: 'recedingSilver',
    glasses: 'square',
    beard: 'none',
    attire: 'suit',
    jaw: 1.05,
    smile: 0.4,
    ageLines: true,
  },
  cooper: {
    hair: 'sweptSilver',
    glasses: 'none',
    beard: 'none',
    attire: 'suit',
    jaw: 1.0,
    smile: 0.75,
    ageLines: true,
  },
  brandenburg: {
    hair: 'partedGrey',
    glasses: 'round',
    beard: 'mustache',
    attire: 'blazer',
    jaw: 1.04,
    smile: 0.5,
    ageLines: true,
  },
  bernerslee: {
    hair: 'partedSoft',
    glasses: 'thin',
    beard: 'none',
    attire: 'shirtTie',
    jaw: 0.96,
    smile: 0.65,
    ageLines: true,
  },
  torvalds: {
    hair: 'sidePartDark',
    glasses: 'none',
    beard: 'none',
    attire: 'polo',
    jaw: 1.02,
    smile: 0.7,
    ageLines: false,
  },
  moran: {
    hair: 'shortDark',
    glasses: 'thin',
    beard: 'stubble',
    attire: 'blazer',
    jaw: 0.98,
    smile: 0.55,
    ageLines: false,
  },
  // 2046 — Figures prospectives de l'archive
  verhoeven: {
    hair: 'bob',
    glasses: 'none',
    beard: 'none',
    attire: 'collarTech',
    jaw: 0.9,
    smile: 0.5,
    ageLines: false,
  },
  takahashi: {
    hair: 'shortNeat',
    glasses: 'thin',
    beard: 'none',
    attire: 'collarTech',
    jaw: 0.98,
    smile: 0.35,
    ageLines: true,
  },
  deschamps: {
    hair: 'wavyMid',
    glasses: 'none',
    beard: 'none',
    attire: 'collarTech',
    jaw: 0.88,
    smile: 0.6,
    ageLines: false,
  },
  jonsdottir: {
    hair: 'updo',
    glasses: 'round',
    beard: 'none',
    attire: 'collarTech',
    jaw: 0.91,
    smile: 0.45,
    ageLines: false,
  },
  benali: {
    hair: 'wavyMid',
    glasses: 'none',
    beard: 'none',
    attire: 'collarTech',
    jaw: 0.89,
    smile: 0.55,
    ageLines: false,
  },
  pellegrini: {
    hair: 'sweptSilver',
    glasses: 'square',
    beard: 'short',
    attire: 'collarTech',
    jaw: 1.0,
    smile: 0.4,
    ageLines: true,
  },
  vandijk: {
    hair: 'shortNeat',
    glasses: 'none',
    beard: 'short',
    attire: 'collarTech',
    jaw: 1.03,
    smile: 0.5,
    ageLines: false,
  },
  kowalski: {
    hair: 'bob',
    glasses: 'thin',
    beard: 'none',
    attire: 'collarTech',
    jaw: 0.9,
    smile: 0.45,
    ageLines: false,
  },
}

function drawHeadSilhouette(ctx, cx, cy, jawScale) {
  ctx.beginPath()
  ctx.moveTo(cx - 27 * jawScale, cy - 6)
  ctx.bezierCurveTo(cx - 29 * jawScale, cy - 38, cx + 29 * jawScale, cy - 38, cx + 27 * jawScale, cy - 6)
  ctx.bezierCurveTo(cx + 25 * jawScale, cy + 16, cx + 14 * jawScale, cy + 31, cx, cy + 34)
  ctx.bezierCurveTo(cx - 14 * jawScale, cy + 31, cx - 25 * jawScale, cy + 16, cx - 27 * jawScale, cy - 6)
  ctx.closePath()
}

function drawHair(ctx, cx, cy, style, fill, highlight, isHolo) {
  ctx.save()
  ctx.fillStyle = fill
  ctx.strokeStyle = highlight
  ctx.lineWidth = isHolo ? 1.1 : 1.0

  if (style === 'bob' || style === 'wavyMid') {
    ctx.beginPath()
    ctx.moveTo(cx - 32, cy - 10)
    ctx.bezierCurveTo(cx - 34, cy - 42, cx + 34, cy - 42, cx + 32, cy - 10)
    ctx.lineTo(cx + (style === 'wavyMid' ? 37 : 32), cy + (style === 'wavyMid' ? 40 : 24))
    ctx.lineTo(cx + 22, cy + 28)
    ctx.lineTo(cx + 24, cy - 12)
    ctx.quadraticCurveTo(cx + 4, cy - 26, cx - 24, cy - 14)
    ctx.lineTo(cx - 22, cy + 28)
    ctx.lineTo(cx - (style === 'wavyMid' ? 37 : 32), cy + (style === 'wavyMid' ? 40 : 24))
    ctx.closePath()
    ctx.fill()
    if (isHolo) ctx.stroke()
  } else if (style === 'updo') {
    ctx.beginPath()
    ctx.arc(cx, cy - 36, 15, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(cx - 28, cy - 10)
    ctx.bezierCurveTo(cx - 30, cy - 40, cx + 30, cy - 40, cx + 28, cy - 10)
    ctx.quadraticCurveTo(cx, cy - 27, cx - 28, cy - 10)
    ctx.closePath()
    ctx.fill()
    if (isHolo) ctx.stroke()
  } else if (style === 'recedingSilver') {
    ctx.beginPath()
    ctx.ellipse(cx - 26, cy - 11, 6, 13, -0.15, 0, Math.PI * 2)
    ctx.ellipse(cx + 26, cy - 11, 6, 13, 0.15, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha *= 0.55
    ctx.beginPath()
    ctx.arc(cx, cy - 26, 20, Math.PI * 1.12, Math.PI * 1.88)
    ctx.fill()
  } else {
    const puff = style === 'sweptSilver' || style === 'partedSoft' ? 6 : 2
    ctx.beginPath()
    ctx.moveTo(cx - 28, cy - 7)
    ctx.bezierCurveTo(cx - 31, cy - 36 - puff, cx + 31, cy - 36 - puff, cx + 28, cy - 7)
    ctx.lineTo(cx + 25, cy - 15)
    ctx.quadraticCurveTo(cx + 6, cy - 24, cx - 10, cy - 21)
    ctx.quadraticCurveTo(cx - 22, cy - 21, cx - 25, cy - 14)
    ctx.closePath()
    ctx.fill()
    if (isHolo) ctx.stroke()
  }

  ctx.strokeStyle = highlight
  ctx.globalAlpha = isHolo ? 0.52 : 0.35
  for (let i = -3; i <= 3; i += 1) {
    ctx.beginPath()
    ctx.moveTo(cx + i * 7, cy - 32)
    ctx.quadraticCurveTo(cx + i * 8, cy - 24, cx + i * 6, cy - 18)
    ctx.stroke()
  }
  ctx.restore()
}

export function drawSepiaArchivalPortrait(canvas, pioneer) {
  const ctx = canvas.getContext('2d')
  if (!ctx || !pioneer) return
  const profile = PORTRAIT_PROFILES[pioneer.portraitId] || PORTRAIT_PROFILES.bernerslee
  const w = canvas.width
  const h = canvas.height
  const cx = w * 0.5
  const headY = h * 0.43

  const bg = ctx.createRadialGradient(cx, headY - 8, 12, cx, h * 0.5, w * 0.72)
  bg.addColorStop(0, '#efe3cb')
  bg.addColorStop(0.55, '#d5c09e')
  bg.addColorStop(1, '#8c704e')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  ctx.strokeStyle = 'rgba(72, 48, 26, 0.08)'
  ctx.lineWidth = 1
  for (let y = 4; y < h; y += 4) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }

  ctx.save()
  const coatGrad = ctx.createLinearGradient(cx - 56, h * 0.65, cx + 56, h)
  coatGrad.addColorStop(0, '#4d3a29')
  coatGrad.addColorStop(0.5, '#332519')
  coatGrad.addColorStop(1, '#23180f')
  ctx.fillStyle = coatGrad
  ctx.beginPath()
  ctx.moveTo(cx - 66, h)
  ctx.quadraticCurveTo(cx - 60, h * 0.74, cx - 22, h * 0.69)
  ctx.lineTo(cx + 22, h * 0.69)
  ctx.quadraticCurveTo(cx + 60, h * 0.74, cx + 66, h)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#ede2cd'
  ctx.beginPath()
  ctx.moveTo(cx - 15, h * 0.69)
  ctx.lineTo(cx, h * 0.87)
  ctx.lineTo(cx + 15, h * 0.69)
  ctx.closePath()
  ctx.fill()

  if (profile.attire === 'suit' || profile.attire === 'shirtTie') {
    ctx.fillStyle = '#5a3d27'
    ctx.beginPath()
    ctx.moveTo(cx - 4, h * 0.73)
    ctx.lineTo(cx + 4, h * 0.73)
    ctx.lineTo(cx + 6, h * 0.94)
    ctx.lineTo(cx, h)
    ctx.lineTo(cx - 6, h * 0.94)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()

  const neckGrad = ctx.createLinearGradient(cx, headY + 24, cx, headY + 56)
  neckGrad.addColorStop(0, '#8d6a49')
  neckGrad.addColorStop(1, '#c3a17b')
  ctx.fillStyle = neckGrad
  ctx.fillRect(cx - 13, headY + 24, 26, 30)

  ctx.fillStyle = '#b48f69'
  ctx.beginPath()
  ctx.ellipse(cx - 27 * profile.jaw, headY + 1, 5, 9, 0, 0, Math.PI * 2)
  ctx.ellipse(cx + 27 * profile.jaw, headY + 1, 5, 9, 0, 0, Math.PI * 2)
  ctx.fill()

  const faceGrad = ctx.createRadialGradient(cx - 6, headY - 8, 6, cx, headY + 4, 38)
  faceGrad.addColorStop(0, '#f0dfc4')
  faceGrad.addColorStop(0.55, '#d5b48c')
  faceGrad.addColorStop(1, '#9c7752')
  ctx.fillStyle = faceGrad
  drawHeadSilhouette(ctx, cx, headY, profile.jaw)
  ctx.fill()
  ctx.strokeStyle = 'rgba(62, 41, 22, 0.45)'
  ctx.lineWidth = 1.2
  ctx.stroke()

  ctx.fillStyle = 'rgba(78, 52, 30, 0.22)'
  ctx.beginPath()
  ctx.ellipse(cx - 11, headY - 3, 7, 4.5, 0, 0, Math.PI * 2)
  ctx.ellipse(cx + 11, headY - 3, 7, 4.5, 0, 0, Math.PI * 2)
  ctx.fill()

  for (const dir of [-1, 1]) {
    const ex = cx + dir * 10.5
    const ey = headY - 3
    ctx.fillStyle = '#f2e8d6'
    ctx.beginPath()
    ctx.ellipse(ex, ey, 4.6, 2.5, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#2d1e12'
    ctx.beginPath()
    ctx.arc(ex, ey, 2.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fff9ee'
    ctx.beginPath()
    ctx.arc(ex - 0.8, ey - 0.7, 0.8, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = '#3d2a1b'
    ctx.lineWidth = 2.1
    ctx.beginPath()
    ctx.moveTo(ex - dir * 5, ey - 5.5)
    ctx.quadraticCurveTo(ex, ey - 7.5, ex + dir * 5.8, ey - 5)
    ctx.stroke()
  }

  ctx.strokeStyle = 'rgba(72, 48, 28, 0.55)'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(cx - 1, headY - 3)
  ctx.lineTo(cx - 2.5, headY + 9)
  ctx.quadraticCurveTo(cx, headY + 12, cx + 3.5, headY + 9)
  ctx.stroke()

  if (profile.beard === 'mustache') {
    ctx.fillStyle = '#4f3c2c'
    ctx.beginPath()
    ctx.ellipse(cx, headY + 14.5, 11, 3.2, 0, 0, Math.PI * 2)
    ctx.fill()
  } else if (profile.beard === 'stubble') {
    ctx.fillStyle = 'rgba(72, 50, 32, 0.25)'
    ctx.beginPath()
    ctx.arc(cx, headY + 14, 19, 0.15 * Math.PI, 0.85 * Math.PI)
    ctx.fill()
  }

  ctx.strokeStyle = '#533522'
  ctx.lineWidth = 1.7
  ctx.beginPath()
  ctx.moveTo(cx - 9, headY + 19)
  ctx.quadraticCurveTo(cx, headY + 19 + profile.smile * 5, cx + 9, headY + 19)
  ctx.stroke()

  if (profile.ageLines) {
    ctx.strokeStyle = 'rgba(84, 56, 32, 0.28)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(cx - 12, headY - 14)
    ctx.quadraticCurveTo(cx, headY - 16, cx + 12, headY - 14)
    ctx.stroke()
  }

  if (profile.glasses !== 'none') {
    ctx.strokeStyle = '#332418'
    ctx.lineWidth = 1.5
    if (profile.glasses === 'round') {
      ctx.beginPath()
      ctx.arc(cx - 10.5, headY - 3, 7.2, 0, Math.PI * 2)
      ctx.moveTo(cx - 3.3, headY - 3)
      ctx.lineTo(cx + 3.3, headY - 3)
      ctx.moveTo(cx + 17.7, headY - 3)
      ctx.arc(cx + 10.5, headY - 3, 7.2, 0, Math.PI * 2)
      ctx.stroke()
    } else {
      ctx.strokeRect(cx - 18, headY - 8, 15, 10)
      ctx.strokeRect(cx + 3, headY - 8, 15, 10)
      ctx.beginPath()
      ctx.moveTo(cx - 3, headY - 3)
      ctx.lineTo(cx + 3, headY - 3)
      ctx.stroke()
    }
  }

  const hairFill =
    profile.hair.includes('Silver') || profile.hair.includes('Grey') ? '#7d6c58' : '#3a291c'
  const hairHi =
    profile.hair.includes('Silver') || profile.hair.includes('Grey') ? '#cbbba4' : '#6b513b'
  drawHair(ctx, cx, headY, profile.hair, hairFill, hairHi, false)

  ctx.strokeStyle = '#6f5538'
  ctx.lineWidth = 2
  ctx.strokeRect(5, 5, w - 10, h - 10)
  ctx.strokeStyle = 'rgba(247, 238, 220, 0.65)'
  ctx.lineWidth = 1
  ctx.strokeRect(8, 8, w - 16, h - 16)

  ctx.fillStyle = 'rgba(38, 26, 15, 0.78)'
  ctx.fillRect(9, h - 24, w - 18, 15)
  ctx.fillStyle = '#efe2c8'
  ctx.font = '600 9px "Trebuchet MS", Tahoma, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(`ARCHIVE PHOTO · ${pioneer.name.toUpperCase()}`, cx, h - 13)
}

export function drawHoloBustPortrait(canvas, pioneer, accentColor = '#38bdf8') {
  const ctx = canvas.getContext('2d')
  if (!ctx || !pioneer) return
  const profile = PORTRAIT_PROFILES[pioneer.portraitId] || PORTRAIT_PROFILES.takahashi
  const w = canvas.width
  const h = canvas.height
  const cx = w * 0.5
  const headY = h * 0.41

  const bg = ctx.createRadialGradient(cx, headY + 18, 10, cx, h * 0.52, w * 0.78)
  bg.addColorStop(0, 'rgba(24, 96, 146, 0.42)')
  bg.addColorStop(0.6, 'rgba(8, 24, 42, 0.9)')
  bg.addColorStop(1, 'rgba(4, 10, 20, 0.98)')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  for (let r = 0; r < 3; r += 1) {
    ctx.strokeStyle = r === 0 ? 'rgba(245, 198, 107, 0.72)' : 'rgba(92, 224, 255, 0.4)'
    ctx.lineWidth = r === 0 ? 1.5 : 1
    ctx.beginPath()
    ctx.ellipse(cx, h - 22, 48 - r * 12, 10 - r * 2.5, 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  const beam = ctx.createLinearGradient(cx, h - 22, cx, 16)
  beam.addColorStop(0, 'rgba(92, 224, 255, 0.24)')
  beam.addColorStop(0.6, 'rgba(92, 224, 255, 0.06)')
  beam.addColorStop(1, 'rgba(92, 224, 255, 0)')
  ctx.fillStyle = beam
  ctx.beginPath()
  ctx.moveTo(cx - 46, h - 22)
  ctx.lineTo(cx - 64, 16)
  ctx.lineTo(cx + 64, 16)
  ctx.lineTo(cx + 46, h - 22)
  ctx.closePath()
  ctx.fill()

  const bustGrad = ctx.createLinearGradient(cx - 50, h * 0.65, cx + 50, h - 24)
  bustGrad.addColorStop(0, 'rgba(56, 189, 248, 0.36)')
  bustGrad.addColorStop(0.5, 'rgba(20, 128, 196, 0.22)')
  bustGrad.addColorStop(1, 'rgba(245, 194, 107, 0.28)')
  ctx.fillStyle = bustGrad
  ctx.strokeStyle = '#6fe7ff'
  ctx.lineWidth = 1.25
  ctx.beginPath()
  ctx.moveTo(cx - 54, h - 24)
  ctx.quadraticCurveTo(cx - 48, h * 0.7, cx - 18, h * 0.64)
  ctx.lineTo(cx + 18, h * 0.64)
  ctx.quadraticCurveTo(cx + 48, h * 0.7, cx + 54, h - 24)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.strokeStyle = '#f5c26b'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(cx - 17, h * 0.64)
  ctx.lineTo(cx, h * 0.75)
  ctx.lineTo(cx + 17, h * 0.64)
  ctx.stroke()

  ctx.fillStyle = 'rgba(56, 189, 248, 0.24)'
  ctx.fillRect(cx - 11, headY + 23, 22, 26)

  const headGrad = ctx.createRadialGradient(cx - 8, headY - 10, 6, cx, headY + 4, 38)
  headGrad.addColorStop(0, 'rgba(186, 244, 255, 0.65)')
  headGrad.addColorStop(0.58, 'rgba(56, 189, 248, 0.32)')
  headGrad.addColorStop(1, 'rgba(245, 194, 107, 0.42)')
  ctx.fillStyle = headGrad
  drawHeadSilhouette(ctx, cx, headY, profile.jaw)
  ctx.fill()
  ctx.strokeStyle = '#9beeff'
  ctx.lineWidth = 1.35
  ctx.stroke()

  ctx.save()
  drawHeadSilhouette(ctx, cx, headY, profile.jaw)
  ctx.clip()
  ctx.strokeStyle = 'rgba(155, 238, 255, 0.22)'
  ctx.lineWidth = 0.8
  for (let y = headY - 32; y <= headY + 34; y += 6) {
    ctx.beginPath()
    ctx.moveTo(cx - 32, y)
    ctx.quadraticCurveTo(cx, y + 3, cx + 32, y)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(cx, headY - 36)
  ctx.lineTo(cx, headY + 36)
  ctx.stroke()
  ctx.restore()

  for (const dir of [-1, 1]) {
    const ex = cx + dir * 10
    const ey = headY - 3
    ctx.strokeStyle = '#e5fbff'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.ellipse(ex, ey, 4.2, 2.1, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#f5c26b'
    ctx.beginPath()
    ctx.arc(ex, ey, 1.5, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = 'rgba(190, 244, 255, 0.8)'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(ex - dir * 4.8, ey - 5.2)
    ctx.quadraticCurveTo(ex, ey - 6.8, ex + dir * 5.2, ey - 4.8)
    ctx.stroke()
  }

  ctx.strokeStyle = 'rgba(245, 194, 107, 0.82)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(cx, headY - 3)
  ctx.lineTo(cx - 1.5, headY + 8)
  ctx.lineTo(cx + 2.5, headY + 9)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(195, 245, 255, 0.82)'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(cx - 8, headY + 18)
  ctx.quadraticCurveTo(cx, headY + 18 + profile.smile * 4, cx + 8, headY + 18)
  ctx.stroke()

  if (profile.glasses !== 'none') {
    ctx.strokeStyle = '#f5c26b'
    ctx.lineWidth = 1.2
    ctx.strokeRect(cx - 17, headY - 7.5, 14, 9)
    ctx.strokeRect(cx + 3, headY - 7.5, 14, 9)
    ctx.beginPath()
    ctx.moveTo(cx - 3, headY - 3)
    ctx.lineTo(cx + 3, headY - 3)
    ctx.stroke()
  }

  drawHair(ctx, cx, headY, profile.hair, 'rgba(38, 148, 206, 0.42)', '#9ef0ff', true)

  ctx.fillStyle = 'rgba(130, 232, 255, 0.06)'
  for (let y = 0; y < h; y += 3) {
    ctx.fillRect(0, y, w, 1)
  }

  ctx.strokeStyle = accentColor || '#56d8ff'
  ctx.lineWidth = 1.5
  const c = 10
  ctx.beginPath()
  ctx.moveTo(5, 5 + c)
  ctx.lineTo(5, 5)
  ctx.lineTo(5 + c, 5)
  ctx.moveTo(w - 5 - c, 5)
  ctx.lineTo(w - 5, 5)
  ctx.lineTo(w - 5, 5 + c)
  ctx.moveTo(5, h - 5 - c)
  ctx.lineTo(5, h - 5)
  ctx.lineTo(5 + c, h - 5)
  ctx.moveTo(w - 5 - c, h - 5)
  ctx.lineTo(w - 5, h - 5)
  ctx.lineTo(w - 5, h - 5 - c)
  ctx.stroke()

  ctx.fillStyle = '#f5c26b'
  ctx.font = '600 8.5px "IBM Plex Mono", Consolas, monospace'
  ctx.textAlign = 'center'
  ctx.fillText(`HOLO-BUSTE · ${pioneer.name.split(' ').slice(-1)[0].toUpperCase()}`, cx, h - 8)
}

export function renderHoloBustOnContext(ctx, ox, oy, w, h, pioneer, accentColor = '#38bdf8') {
  if (!ctx || !pioneer) return
  ctx.save()
  ctx.translate(ox, oy)
  ctx.scale(w / 184, h / 208)
  drawHoloBustPortrait({ getContext: () => ctx, width: 184, height: 208 }, pioneer, accentColor)
  ctx.restore()
}
