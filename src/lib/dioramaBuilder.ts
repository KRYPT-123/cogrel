import * as THREE from 'three'
import { RARITY_META, SP_FIGURES, type Figure } from '../data/figures'

/** Deterministic PRNG per figure so all 500 figures have distinct, repeatable artwork & diorama variations */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Generate high-res CanvasTextures for the redesigned 3D Rounded Sea-Crystal Blind-Box */
export function createCrystalBoxTextures(packName: string, packBadge: string, accent: string) {
  const mk = (w: number, h: number) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return { c, ctx: c.getContext('2d')! }
  }

  // 1. Front Body Texture
  const front = mk(512, 420)
  {
    const { ctx } = front
    const g = ctx.createLinearGradient(0, 0, 512, 420)
    g.addColorStop(0, '#0ea5e9')
    g.addColorStop(0.5, accent)
    g.addColorStop(1, '#0c4a6e')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 512, 420)

    const streak = ctx.createLinearGradient(0, 0, 320, 420)
    streak.addColorStop(0, 'rgba(255,255,255,0.34)')
    streak.addColorStop(0.45, 'rgba(255,255,255,0.06)')
    streak.addColorStop(1, 'rgba(186,230,253,0.16)')
    ctx.fillStyle = streak
    ctx.fillRect(0, 0, 512, 420)

    ctx.strokeStyle = 'rgba(255,255,255,0.52)'
    ctx.lineWidth = 3.5
    roundRectPath(ctx, 18, 18, 476, 384, 22)
    ctx.stroke()

    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    ctx.font = '600 17px system-ui, -apple-system, sans-serif'
    ctx.fillText('COGREL · 500', 38, 54)

    roundRectPath(ctx, 362, 28, 112, 34, 17)
    ctx.fillStyle = 'rgba(255,255,255,0.22)'
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = '600 15px system-ui, -apple-system, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(packBadge, 418, 50)

    ctx.save()
    ctx.translate(256, 202)
    ctx.rotate(-0.04)
    ctx.fillStyle = 'rgba(255,255,255,0.14)'
    roundRectPath(ctx, -156, -68, 312, 130, 28)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'
    ctx.lineWidth = 2.5
    ctx.stroke()

    ctx.fillStyle = '#ffffff'
    ctx.shadowColor = 'rgba(7, 25, 48, 0.35)'
    ctx.shadowBlur = 18
    ctx.font = '800 66px Georgia, serif'
    ctx.fillText('Cogrel', 0, 12)
    ctx.shadowBlur = 0
    ctx.fillStyle = 'rgba(224,242,254,0.95)'
    ctx.font = '600 21px system-ui, -apple-system, sans-serif'
    ctx.fillText(packName, 0, 48)
    ctx.restore()

    ctx.textAlign = 'left'
    ctx.fillStyle = 'rgba(255,255,255,0.82)'
    ctx.font = '600 14px system-ui, -apple-system, sans-serif'
    ctx.fillText('N / R / SR / S / SSR / SP', 38, 382)
    ctx.textAlign = 'right'
    ctx.fillText('LIQUID GLASS', 474, 382)
  }

  // 2. Side Body Texture
  const side = mk(384, 420)
  {
    const { ctx } = side
    const g = ctx.createLinearGradient(0, 0, 384, 420)
    g.addColorStop(0, '#0284c7')
    g.addColorStop(0.55, accent)
    g.addColorStop(1, '#082f49')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 384, 420)

    ctx.strokeStyle = 'rgba(255,255,255,0.4)'
    ctx.lineWidth = 3
    roundRectPath(ctx, 18, 18, 348, 384, 20)
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.fillStyle = 'rgba(255,255,255,0.78)'
    ctx.font = '700 14px system-ui, sans-serif'
    ctx.fillText('COGREL COLLECTOR SERIES', 192, 56)

    ctx.beginPath()
    ctx.arc(192, 206, 62, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.16)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.font = '800 56px Georgia, serif'
    ctx.fillText('C', 192, 226)

    ctx.fillStyle = 'rgba(255,255,255,0.74)'
    ctx.font = '600 14px monospace'
    ctx.fillText('30 SP · 500 LEGENDS', 192, 378)
  }

  // 3. Lid Front Texture
  const lidFront = mk(512, 160)
  {
    const { ctx } = lidFront
    const g = ctx.createLinearGradient(0, 0, 512, 160)
    g.addColorStop(0, '#38bdf8')
    g.addColorStop(0.5, accent)
    g.addColorStop(1, '#0369a1')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 512, 160)
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    ctx.fillRect(0, 0, 512, 42)
    ctx.textAlign = 'center'
    ctx.fillStyle = 'rgba(255,255,255,0.92)'
    ctx.font = '700 21px system-ui, sans-serif'
    ctx.fillText('F I G U R E  ·  B O X', 256, 94)
  }

  // 4. Lid Top Texture
  const lidTop = mk(512, 420)
  {
    const { ctx } = lidTop
    const g = ctx.createLinearGradient(0, 0, 512, 420)
    g.addColorStop(0, '#e0f2fe')
    g.addColorStop(0.5, '#7dd3fc')
    g.addColorStop(1, accent)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 512, 420)

    ctx.strokeStyle = 'rgba(255,255,255,0.75)'
    ctx.lineWidth = 4
    roundRectPath(ctx, 24, 24, 464, 372, 26)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(256, 210, 74, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.48)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'
    ctx.lineWidth = 4
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.fillStyle = '#0369a1'
    ctx.font = '800 66px Georgia, serif'
    ctx.fillText('C', 256, 232)
  }

  const toTex = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
  }
  return {
    front: toTex(front.c),
    side: toTex(side.c),
    lidFront: toTex(lidFront.c),
    lidTop: toTex(lidTop.c),
  }
}

/** Card Back Texture (deep sapphire geometric filigree matching reference video 00:08) */
export function createCardBackTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 1080
  const ctx = c.getContext('2d')!

  const bg = ctx.createLinearGradient(0, 0, 768, 1080)
  bg.addColorStop(0, '#0c214a')
  bg.addColorStop(0.5, '#173775')
  bg.addColorStop(1, '#071430')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 768, 1080)

  ctx.strokeStyle = 'rgba(186,230,253,0.48)'
  ctx.lineWidth = 4
  roundRectPath(ctx, 32, 32, 704, 1016, 36)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'
  ctx.lineWidth = 2
  roundRectPath(ctx, 50, 50, 668, 980, 26)
  ctx.stroke()

  ctx.save()
  ctx.translate(384, 540)
  ctx.strokeStyle = 'rgba(186,230,253,0.28)'
  ctx.lineWidth = 2.2
  for (let i = 0; i < 24; i++) {
    ctx.rotate((Math.PI * 2) / 24)
    ctx.beginPath()
    ctx.ellipse(0, 96, 54, 148, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(0, 0, 128, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(12, 33, 74, 0.85)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(224,242,254,0.7)'
  ctx.lineWidth = 3
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.fillStyle = '#ffffff'
  ctx.font = '800 62px Georgia, serif'
  ctx.fillText('Cogrel', 0, 12)
  ctx.fillStyle = '#93c5fd'
  ctx.font = '600 20px system-ui, sans-serif'
  ctx.fillText('FIGURE · BOX', 0, 48)
  ctx.restore()

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/** Helper: Draw domain-specific 2D Game Splash Art Scenic Background (Arknights / Genshin / Honkai inspired!) */
function drawGameSplashBackdrop(ctx: CanvasRenderingContext2D, figure: Figure, w: number, h: number) {
  const [c1, c2, c3] = figure.palette
  const tier = RARITY_META[figure.rarity].tier
  const rand = mulberry32(figure.id * 971)

  // Rich atmospheric gradient tuned by rarity tier
  const bg = ctx.createLinearGradient(0, 0, w, h)
  if (figure.rarity === 'SP') {
    bg.addColorStop(0, '#070a14')
    bg.addColorStop(0.38, '#1a1228')
    bg.addColorStop(0.72, '#2d1c0c')
    bg.addColorStop(1, '#090d16')
  } else if (figure.rarity === 'SSR') {
    bg.addColorStop(0, '#1c1208')
    bg.addColorStop(0.45, '#451a03')
    bg.addColorStop(0.8, c1)
    bg.addColorStop(1, '#0f172a')
  } else if (figure.rarity === 'S') {
    bg.addColorStop(0, '#1f0815')
    bg.addColorStop(0.48, '#4c0519')
    bg.addColorStop(1, '#0f172a')
  } else if (figure.rarity === 'SR') {
    bg.addColorStop(0, '#130b2e')
    bg.addColorStop(0.5, '#2e1065')
    bg.addColorStop(1, '#0c1e38')
  } else if (figure.rarity === 'R') {
    bg.addColorStop(0, '#08203e')
    bg.addColorStop(0.52, '#0c4a6e')
    bg.addColorStop(1, '#0f172a')
  } else {
    // Even N-tier gets a genuinely refined art-gallery gradient!
    bg.addColorStop(0, '#162234')
    bg.addColorStop(0.5, '#273c56')
    bg.addColorStop(1, '#0f1b2b')
  }
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Dramatic backlit aura behind character
  const aura = ctx.createRadialGradient(w * 0.5, h * 0.36, 30, w * 0.5, h * 0.4, w * 0.62)
  aura.addColorStop(0, figure.rarity === 'SP' ? 'rgba(253,224,71,0.52)' : figure.rarity === 'SSR' ? 'rgba(251,191,36,0.45)' : `${c2}66`)
  aura.addColorStop(0.45, `${c1}44`)
  aura.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = aura
  ctx.fillRect(0, 0, w, h)

  // Domain-specific 2D game splash motifs
  ctx.save()
  if (figure.category === 'cn_ancient') {
    // Golden crescent moon + ink-wash mountains
    ctx.beginPath()
    ctx.arc(w * 0.72, h * 0.22, 92, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(254, 240, 138, 0.28)'
    ctx.fill()
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)'
    ctx.beginPath()
    ctx.moveTo(0, h * 0.68)
    ctx.quadraticCurveTo(w * 0.28, h * 0.46, w * 0.54, h * 0.62)
    ctx.quadraticCurveTo(w * 0.8, h * 0.44, w, h * 0.64)
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    ctx.fill()
  } else if (figure.category === 'science' || figure.category === 'business_sport') {
    // Precision orbital rings + telemetry vectors
    ctx.strokeStyle = 'rgba(186,230,253,0.22)'
    ctx.lineWidth = 2
    for (let i = 0; i < 3; i++) {
      ctx.beginPath()
      ctx.ellipse(w * 0.5, h * 0.38, 170 + i * 75, 65 + i * 32, -0.35 + i * 0.22, 0, Math.PI * 2)
      ctx.stroke()
    }
  } else if (figure.category === 'hiphop' || figure.category === 'music') {
    // Dynamic diagonal soundwave / stage neon beams
    for (let i = 0; i < 14; i++) {
      const bx = 54 + i * 48
      const bh = 90 + rand() * 260
      ctx.fillStyle = i % 2 === 0 ? `${c2}22` : `${c3}20`
      ctx.fillRect(bx, h * 0.58 - bh, 22, bh)
    }
  } else if (figure.category === 'football' || figure.category === 'basketball') {
    // Dramatic stadium arena spotlight rays
    for (let i = 0; i < 5; i++) {
      ctx.beginPath()
      ctx.moveTo(w * (0.1 + i * 0.2), 0)
      ctx.lineTo(w * (0.35 + i * 0.14), h * 0.72)
      ctx.lineTo(w * (0.18 + i * 0.14), h * 0.72)
      ctx.closePath()
      ctx.fillStyle = 'rgba(255,255,255,0.065)'
      ctx.fill()
    }
  } else {
    // Classical architectural diagonal rays & geometric frame diamond
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'
    ctx.lineWidth = 2.5
    ctx.translate(w * 0.5, h * 0.38)
    ctx.rotate(Math.PI / 4)
    ctx.strokeRect(-185, -185, 370, 370)
    ctx.strokeRect(-155, -155, 310, 310)
  }
  ctx.restore()

  // High-tier geometric magic circle / starburst aura behind character (SR / S / SSR / SP)
  if (tier >= 3) {
    ctx.save()
    ctx.translate(w * 0.5, h * 0.37)
    ctx.strokeStyle = figure.rarity === 'SP' ? 'rgba(251,191,36,0.52)' : figure.rarity === 'SSR' ? 'rgba(253,224,71,0.42)' : 'rgba(255,255,255,0.22)'
    ctx.lineWidth = tier >= 5 ? 2.5 : 1.6
    ctx.beginPath()
    ctx.arc(0, 0, 235, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([12, 8])
    ctx.beginPath()
    ctx.arc(0, 0, 265, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
    // Radiating light rays for SSR & SP
    if (tier >= 5) {
      const rays = figure.rarity === 'SP' ? 24 : 16
      for (let i = 0; i < rays; i++) {
        ctx.rotate((Math.PI * 2) / rays)
        ctx.beginPath()
        ctx.moveTo(0, -120)
        ctx.lineTo(6, -340)
        ctx.lineTo(-6, -340)
        ctx.closePath()
        ctx.fillStyle = figure.rarity === 'SP' ? 'rgba(254,240,138,0.12)' : 'rgba(251,191,36,0.09)'
        ctx.fill()
      }
    }
    ctx.restore()
  }

  // Floating light bokeh / star dust scaled by rarity
  const sparkCount = 14 + tier * 10
  for (let i = 0; i < sparkCount; i++) {
    const sx = rand() * w
    const sy = rand() * h * 0.85
    const sr = 1.5 + rand() * (tier >= 5 ? 5.5 : 3.2)
    ctx.beginPath()
    ctx.arc(sx, sy, sr, 0, Math.PI * 2)
    ctx.fillStyle = figure.rarity === 'SP' && i % 3 === 0 ? 'rgba(253,224,71,0.85)' : 'rgba(255,255,255,0.55)'
    ctx.fill()
  }
}

/**
 * Draw Stylized 2D Game Standing Illustration (立绘) Layer:
 * - If real portrait loaded: cel-enhanced game-art graded character cutout blended seamlessly into splash art with rim glow!
 * - If offline/no portrait: bespoke stylized 2D anime/editorial standing bust with sharp contour & dramatic rim light.
 */
function drawCharacterTachie(
  ctx: CanvasRenderingContext2D,
  figure: Figure,
  portraitImg: HTMLImageElement | null,
  w: number,
  h: number,
) {
  const [c1, c2, c3] = figure.palette
  const tier = RARITY_META[figure.rarity].tier

  // Full-bleed character standing frame (Arknights / Star Rail style tall portrait window)
  const fx = 52
  const fy = 62
  const fw = w - 104
  const fh = h - 300

  ctx.save()
  roundRectPath(ctx, fx, fy, fw, fh, 26)
  ctx.clip()

  if (portraitImg && portraitImg.naturalWidth > 40) {
    // 1. Draw real portrait scaled generously into tall standing-art frame with cel-vibrant game color grading
    const iw = portraitImg.naturalWidth
    const ih = portraitImg.naturalHeight
    const sc = Math.max(fw / iw, fh / ih)
    const dw = iw * sc
    const dh = ih * sc
    const dx = fx + (fw - dw) / 2
    const dy = fy + Math.min(0, (fh - dh) * 0.16)

    ctx.save()
    ctx.filter = tier >= 5
      ? 'contrast(1.16) saturate(1.24) brightness(1.04)'
      : 'contrast(1.12) saturate(1.18) brightness(1.02)'
    ctx.drawImage(portraitImg, dx, dy, dw, dh)
    ctx.restore()

    // 2. 2D Game-Illustration Atmospheric Rim-Light & Color-Wash Integration (transforms raw photo -> cohesive splash card!)
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    const rimL = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh)
    rimL.addColorStop(0, `${c2}55`)
    rimL.addColorStop(0.45, 'rgba(0,0,0,0)')
    rimL.addColorStop(1, figure.rarity === 'SP' ? 'rgba(251,191,36,0.48)' : `${c3}44`)
    ctx.fillStyle = rimL
    ctx.fillRect(fx, fy, fw, fh)
    ctx.restore()

    // 3. Soft halftone comic/game-illustration texture along lower fade
    const fade = ctx.createLinearGradient(0, fy + fh * 0.56, 0, fy + fh)
    fade.addColorStop(0, 'rgba(9,13,22,0)')
    fade.addColorStop(0.62, 'rgba(9,13,22,0.55)')
    fade.addColorStop(1, 'rgba(9,13,22,0.95)')
    ctx.fillStyle = fade
    ctx.fillRect(fx, fy + fh * 0.56, fw, fh * 0.44)
  } else {
    // Bespoke 2D Editorial Anime/Game Standing Art Fallback (sharp proportions, flowing cloak/collar, dramatic rim light)
    const cx = fx + fw * 0.5
    const baseY = fy + fh
    // Flowing dramatic energy scarf/cape behind shoulders
    ctx.fillStyle = c2
    ctx.globalAlpha = 0.55
    ctx.beginPath()
    ctx.moveTo(cx - 180, baseY)
    ctx.quadraticCurveTo(cx - 210, baseY - 260, cx - 75, baseY - 350)
    ctx.lineTo(cx + 95, baseY - 340)
    ctx.quadraticCurveTo(cx + 220, baseY - 220, cx + 195, baseY)
    ctx.closePath()
    ctx.fill()
    ctx.globalAlpha = 1

    // Sculpted anime/editorial shoulder & coat silhouette
    const coatG = ctx.createLinearGradient(cx - 140, baseY - 380, cx + 140, baseY)
    coatG.addColorStop(0, c1)
    coatG.addColorStop(1, '#0f172a')
    ctx.fillStyle = coatG
    ctx.beginPath()
    ctx.moveTo(cx - 165, baseY)
    ctx.quadraticCurveTo(cx - 145, baseY - 280, cx - 52, baseY - 335)
    ctx.lineTo(cx + 52, baseY - 335)
    ctx.quadraticCurveTo(cx + 145, baseY - 280, cx + 165, baseY)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'
    ctx.lineWidth = 3
    ctx.stroke()

    // Crisp collar V-trim
    ctx.fillStyle = c3
    ctx.beginPath()
    ctx.moveTo(cx - 52, baseY - 335)
    ctx.lineTo(cx, baseY - 210)
    ctx.lineTo(cx + 52, baseY - 335)
    ctx.closePath()
    ctx.fill()

    // Editorial sculpted neck & head with luminous rim highlight
    ctx.fillStyle = '#e2e8f0'
    ctx.fillRect(cx - 24, baseY - 385, 48, 60)
    ctx.beginPath()
    ctx.ellipse(cx, baseY - 448, 72, 86, 0, 0, Math.PI * 2)
    ctx.fillStyle = '#f8fafc'
    ctx.fill()
    ctx.strokeStyle = c2
    ctx.lineWidth = 4
    ctx.stroke()

    // Stylish hair crown sweep
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.arc(cx, baseY - 462, 78, Math.PI * 0.92, Math.PI * 2.08)
    ctx.lineTo(cx + 68, baseY - 418)
    ctx.quadraticCurveTo(cx, baseY - 488, cx - 72, baseY - 422)
    ctx.closePath()
    ctx.fill()
  }

  // Dynamic diagonal kinetic light-slash across upper art (SR / S / SSR / SP!)
  if (tier >= 3) {
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    const slash = ctx.createLinearGradient(fx, fy + fh * 0.2, fx + fw, fy + fh * 0.65)
    slash.addColorStop(0, 'rgba(255,255,255,0)')
    slash.addColorStop(0.46, 'rgba(255,255,255,0)')
    slash.addColorStop(0.5, figure.rarity === 'SP' ? 'rgba(254,240,138,0.52)' : 'rgba(186,230,253,0.34)')
    slash.addColorStop(0.54, 'rgba(255,255,255,0)')
    slash.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = slash
    ctx.fillRect(fx, fy, fw, fh)
    ctx.restore()
  }

  // Vertical side editorial calligraphy watermark (classic Arknights / Star Rail card detail!)
  ctx.save()
  ctx.translate(fx + fw - 30, fy + 36)
  ctx.fillStyle = 'rgba(255,255,255,0.78)'
  ctx.font = '700 18px monospace'
  ctx.rotate(Math.PI / 2)
  ctx.fillText(`COGREL ARCHIVE // ${figure.categoryLabel} // ${figure.code}`, 0, 0)
  ctx.restore()

  ctx.restore()
}

/**
 * Render the complete 6-Tier 2D Game-Art Standing Illustration Collector Card (`768 x 1080`):
 * N (Silver Satin) -> R (Sapphire Foil) -> SR (Amethyst Prism) -> S (Crimson Platinum Lenticular)
 * -> SSR (24K Liquid Gold Holo) -> SP (Obsidian-Gold Diamond Supreme, Limited 30!)
 */
export function renderCollectorCardCanvas(
  canvas: HTMLCanvasElement,
  figure: Figure,
  portraitImg: HTMLImageElement | null,
) {
  const w = 768
  const h = 1080
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const meta = RARITY_META[figure.rarity]
  const tier = meta.tier

  // 1. Scenic 2D Game Splash Art Backdrop
  drawGameSplashBackdrop(ctx, figure, w, h)

  // 2. 2D Game-Grade Standing Character 立绘
  drawCharacterTachie(ctx, figure, portraitImg, w, h)

  // 3. Subtle built-in optical lenticular grating lines (enhanced dynamically in real-time by the WebGL GLSL shader!)
  if (tier >= 2) {
    ctx.save()
    ctx.globalAlpha = 0.04 + tier * 0.014
    for (let x = 0; x < w; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? '#ffffff' : '#38bdf8'
      ctx.fillRect(x, 0, 2, h)
    }
    ctx.restore()
  }

  // 4. Tier-Scaled Luxury Ornamental Card Frame (even N is razor-sharp & refined!)
  const borderGrad = ctx.createLinearGradient(0, 0, w, h)
  if (figure.rarity === 'SP') {
    borderGrad.addColorStop(0, '#fef08a')
    borderGrad.addColorStop(0.25, '#f59e0b')
    borderGrad.addColorStop(0.5, '#f472b6')
    borderGrad.addColorStop(0.75, '#38bdf8')
    borderGrad.addColorStop(1, '#fef08a')
  } else if (figure.rarity === 'SSR') {
    borderGrad.addColorStop(0, '#fef9c3')
    borderGrad.addColorStop(0.45, '#f59e0b')
    borderGrad.addColorStop(1, '#fde047')
  } else if (figure.rarity === 'S') {
    borderGrad.addColorStop(0, '#ffe4e6')
    borderGrad.addColorStop(0.5, '#f43f5e')
    borderGrad.addColorStop(1, '#c084fc')
  } else if (figure.rarity === 'SR') {
    borderGrad.addColorStop(0, '#ede9fe')
    borderGrad.addColorStop(0.5, '#8b5cf6')
    borderGrad.addColorStop(1, '#38bdf8')
  } else if (figure.rarity === 'R') {
    borderGrad.addColorStop(0, '#e0f2fe')
    borderGrad.addColorStop(0.5, '#0284c7')
    borderGrad.addColorStop(1, '#2dd4bf')
  } else {
    borderGrad.addColorStop(0, '#f8fafc')
    borderGrad.addColorStop(0.5, '#94a3b8')
    borderGrad.addColorStop(1, '#e2e8f0')
  }

  // Outer bevelled collector border
  ctx.strokeStyle = borderGrad
  ctx.lineWidth = tier >= 5 ? 14 : tier >= 3 ? 10 : 7
  roundRectPath(ctx, 22, 22, w - 44, h - 44, 34)
  ctx.stroke()

  // Inner fine hairline frame
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'
  ctx.lineWidth = 2
  roundRectPath(ctx, 42, 42, w - 84, h - 84, 24)
  ctx.stroke()

  // Ornate corner diamond/filigree accents for S / SSR / SP
  if (tier >= 4) {
    const corners = [[42, 42], [w - 42, 42], [42, h - 42], [w - 42, h - 42]]
    ctx.fillStyle = borderGrad
    for (const [cx, cy] of corners) {
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(Math.PI / 4)
      ctx.fillRect(-11, -11, 22, 22)
      ctx.restore()
    }
  }

  // 5. Top-Left Rarity Crest Badge (Ultra-crisp gacha stamp!)
  ctx.save()
  const badgeW = figure.rarity === 'SP' ? 210 : 158
  roundRectPath(ctx, 52, 52, badgeW, 56, 28)
  ctx.fillStyle = figure.rarity === 'SP' ? 'rgba(9,13,22,0.88)' : 'rgba(15,23,42,0.78)'
  ctx.fill()
  ctx.strokeStyle = borderGrad
  ctx.lineWidth = 3.5
  ctx.stroke()

  ctx.textAlign = 'left'
  ctx.fillStyle = figure.rarity === 'SP' ? '#fde047' : figure.rarity === 'SSR' ? '#fbbf24' : '#ffffff'
  ctx.font = '900 28px Georgia, serif'
  ctx.fillText(figure.rarity, 74, 90)

  ctx.fillStyle = 'rgba(226,232,240,0.92)'
  ctx.font = '700 17px system-ui, sans-serif'
  const spIdx = figure.rarity === 'SP' ? SP_FIGURES.findIndex((x) => x.id === figure.id) + 1 : 0
  ctx.fillText(figure.rarity === 'SP' ? `限定 ${String(spIdx).padStart(2, '0')}/30` : meta.label.split('·')[1]?.trim() || '', figure.rarity === 'SP' ? 124 : 130, 88)
  ctx.restore()

  // 6. Bottom Game-Art Nameplate Panel (clean frosted glass typography dock)
  ctx.save()
  roundRectPath(ctx, 52, h - 246, w - 104, 186, 24)
  ctx.fillStyle = figure.rarity === 'SP' ? 'rgba(9,13,22,0.84)' : 'rgba(11,22,38,0.78)'
  ctx.fill()
  ctx.strokeStyle = borderGrad
  ctx.lineWidth = tier >= 5 ? 3 : 2
  ctx.stroke()

  // Stars row reflecting rarity tier (1 to 6 stars!)
  ctx.textAlign = 'left'
  ctx.fillStyle = figure.rarity === 'SP' ? '#fde047' : figure.rarity === 'SSR' ? '#fbbf24' : figure.rarity === 'S' ? '#fb7185' : '#7dd3fc'
  ctx.font = '700 20px system-ui, sans-serif'
  ctx.fillText('★'.repeat(tier) + '☆'.repeat(6 - tier), 78, h - 204)

  ctx.textAlign = 'right'
  ctx.fillStyle = 'rgba(203,213,225,0.88)'
  ctx.font = '700 18px monospace'
  ctx.fillText(`${figure.categoryLabel} · ${figure.code}/500`, w - 78, h - 204)

  // Character Name & Epithet
  ctx.textAlign = 'left'
  ctx.fillStyle = '#ffffff'
  ctx.font = '900 46px system-ui, -apple-system, sans-serif'
  ctx.fillText(figure.name, 78, h - 142)

  ctx.fillStyle = figure.rarity === 'SP' ? '#fde68a' : '#bae6fd'
  ctx.font = '600 23px system-ui, -apple-system, sans-serif'
  ctx.fillText(`${figure.alias}  ·  ${meta.foilDesc}`, 78, h - 98)

  // Bottom metallic foil authenticity micro-line
  ctx.fillStyle = borderGrad
  ctx.fillRect(78, h - 78, 120, 4)
  ctx.textAlign = 'right'
  ctx.fillStyle = 'rgba(148,163,184,0.85)'
  ctx.font = '600 15px monospace'
  ctx.fillText(`COGREL 2D LENTICULAR FOIL · ${figure.rarity}`, w - 78, h - 72)
  ctx.restore()
}

/**
 * Builds the Stage 4 3D Architectural Voxel Diorama Base + Multi-Layer 3D Parallax 2D-立绘 Crystal Sculpture!
 * If a real `.glb` 3D figurine model is loaded via GLTFLoader, `hasCustomGlb = true` omits the acrylic standee
 * so the real 3D `.glb` statue stands majestically right on top of the architectural diorama plinth!
 */
export function buildFigureDiorama(
  figure: Figure,
  portraitImg?: HTMLImageElement | null,
  hasCustomGlb = false,
): THREE.Group {
  const root = new THREE.Group()
  const rand = mulberry32(figure.id * 2654435761)
  const [c1, c2] = figure.palette
  const tier = RARITY_META[figure.rarity].tier
  const isSP = figure.rarity === 'SP'
  const isSSR = figure.rarity === 'SSR'

  const baseHueMap: Record<Figure['category'], [number, number, number]> = {
    hiphop: [0xdbe3ee, 0x9aa8bc, 0x475569],
    basketball: [0xe6d3bc, 0xc49a6c, 0x475569],
    football: [0x6ee7b7, 0x34d399, 0xe2e8f0],
    cn_ancient: [0xdbe4ec, 0xa8bac9, 0xb91c1c],
    world_history: [0xf1eee9, 0xd6cfc3, 0xa89f91],
    science: [0xe2e8f0, 0x94a3b8, 0x38bdf8],
    cinema: [0xe2e8f0, 0x94a3b8, 0xdc2626],
    music: [0xd8e0ec, 0x94a3b8, 0x7c3aed],
    art: [0xf4f1ec, 0xd9d2c7, 0xb45309],
    business_sport: [0xe2e8f0, 0xa8b8cc, 0xd97706],
  }
  const [matMainHex, matMidHex, matAccentHex] = baseHueMap[figure.category]

  // SP figures get an obsidian-marble & brushed-gold museum monument pedestal!
  const matStoneLight = new THREE.MeshStandardMaterial({
    color: isSP ? 0x1e2433 : matMainHex,
    roughness: isSP ? 0.32 : 0.72,
    metalness: isSP ? 0.35 : 0.05,
  })
  const matStoneMid = new THREE.MeshStandardMaterial({
    color: isSP ? 0x0f1420 : matMidHex,
    roughness: isSP ? 0.38 : 0.78,
    metalness: isSP ? 0.4 : 0.08,
  })
  const matStoneDark = new THREE.MeshStandardMaterial({ color: matAccentHex, roughness: 0.45, metalness: 0.25 })
  const matMetal = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.2, metalness: 0.9 })
  const matGold = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.18, metalness: 0.94 })

  let orderCounter = 0
  const addPart = (mesh: THREE.Object3D, parent: THREE.Object3D = root) => {
    mesh.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true
        child.receiveShadow = true
      }
    })
    mesh.userData.buildOrder = orderCounter++
    mesh.userData.targetY = mesh.position.y
    parent.add(mesh)
    return mesh
  }

  // 1. Multi-Tiered Architectural Voxel Diorama Base
  const slab = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.22, 2.45), matStoneMid)
  slab.position.set(0, -1.02, 0)
  addPart(slab)

  const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 2.2), matStoneLight)
  upperDeck.position.set(0, -0.85, 0)
  addPart(upperDeck)

  // Left-side architectural stone steps (exact 00:13 geometry)
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(0.95 - s * 0.14, 0.14, 0.86 - s * 0.05),
      s % 2 === 0 ? matStoneLight : matStoneMid,
    )
    step.position.set(-1.18 - s * 0.03, -0.73 + s * 0.13, 0.36 - s * 0.08)
    addPart(step)
  }

  // Center architectural plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.34, 0.78), matStoneLight)
  plinth.position.set(-0.02, -0.62, 0.06)
  addPart(plinth)

  // Rarity luminous edge trim on plinth
  const rimHex = isSP ? 0xfbbf24 : isSSR ? 0xf59e0b : figure.rarity === 'S' ? 0xf43f5e : figure.rarity === 'SR' ? 0xa855f7 : 0x38bdf8
  const plinthRim = new THREE.Mesh(
    new THREE.BoxGeometry(1.68, 0.045, 0.84),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: rimHex,
      emissiveIntensity: 0.55 + tier * 0.18,
      roughness: 0.18,
      metalness: 0.75,
    }),
  )
  plinthRim.position.set(-0.02, -0.44, 0.06)
  addPart(plinthRim)

  // Staggered architectural voxel ruins/backdrop pillars
  const wallCols = [
    { x: 0.9, z: -0.68, h: 4 + Math.floor(rand() * 2) },
    { x: 1.24, z: -0.62, h: 5 + Math.floor(rand() * 2) },
    { x: 1.52, z: -0.36, h: 3 + Math.floor(rand() * 2) },
    { x: 0.54, z: -0.74, h: 2 + Math.floor(rand() * 2) },
    { x: -1.18, z: -0.66, h: 3 + Math.floor(rand() * 2) },
  ]
  for (const col of wallCols) {
    for (let b = 0; b < col.h; b++) {
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.3, 0.3),
        (b + Math.floor(Math.abs(col.x) * 10)) % 2 === 0 ? matStoneLight : matStoneMid,
      )
      block.position.set(col.x + (rand() - 0.5) * 0.04, -0.65 + b * 0.31, col.z)
      addPart(block)
    }
  }

  // Scattered architectural rubble chips
  for (let i = 0; i < 10; i++) {
    const chip = new THREE.Mesh(
      new THREE.BoxGeometry(0.11 + rand() * 0.09, 0.07 + rand() * 0.05, 0.11 + rand() * 0.08),
      i % 2 === 0 ? matStoneLight : matStoneMid,
    )
    const angle = rand() * Math.PI * 2
    const rad = 1.15 + rand() * 0.42
    chip.position.set(Math.cos(angle) * rad * 1.15, -0.76, Math.sin(angle) * rad * 0.72)
    chip.rotation.y = rand() * Math.PI
    addPart(chip)
  }

  // 2. Domain-specific sculptural props on diorama
  if (figure.category === 'basketball') {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.1, 10), matMetal)
    post.position.set(1.24, 0.26, -0.18)
    addPart(post)
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.5, 0.04),
      new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.75, roughness: 0.12 }),
    )
    board.position.set(1.06, 1.14, -0.02)
    board.rotation.y = -0.45
    addPart(board)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 10, 22), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3, metalness: 0.6 }))
    rim.position.set(0.92, 0.99, 0.12)
    rim.rotation.x = Math.PI / 2
    addPart(rim)
  } else if (figure.category === 'football') {
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8), matWhite)
    p1.position.set(0.88, -0.32, 0.55)
    addPart(p1)
    const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8), matWhite)
    p2.position.set(1.48, -0.32, 0.15)
    addPart(p2)
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.78, 8), matWhite)
    bar.position.set(1.18, 0.15, 0.35)
    bar.rotation.set(0, 0.56, Math.PI / 2)
    addPart(bar)
  } else if (figure.category === 'cn_ancient') {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.9, 14), matStoneDark)
    pillar.position.set(1.18, 0.16, 0.24)
    addPart(pillar)
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.95 }))
    lantern.position.set(-1.18, 0.12, -0.22)
    addPart(lantern)
  } else if (figure.category === 'music' || figure.category === 'hiphop') {
    for (let b = 0; b < 3; b++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.48 + b * 0.32, 0.14),
        new THREE.MeshStandardMaterial({ color: c2, emissive: c1, emissiveIntensity: 0.6, roughness: 0.2 }),
      )
      bar.position.set(0.98 + b * 0.2, -0.56 + (0.48 + b * 0.32) / 2, 0.4)
      addPart(bar)
    }
  } else {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.35, 12), isSP ? matGold : matStoneLight)
    col.position.set(1.16, -0.1, 0.26)
    addPart(col)
  }

  // 3. MULTI-LAYER 3D OPTICAL PARALLAX 2D-立绘 CRYSTAL COLLECTIBLE STAND (skipped if a real .glb 3D statue is mounted!)
  if (!hasCustomGlb) {
    const standGroup = new THREE.Group()
    standGroup.position.set(-0.02, 0.56, 0.06)

    // Render full 2D Game-Art 立绘 texture
    const artC = document.createElement('canvas')
    renderCollectorCardCanvas(artC, figure, portraitImg ?? null)
    const artTex = new THREE.CanvasTexture(artC)
    artTex.colorSpace = THREE.SRGBColorSpace
    artTex.anisotropy = 4

    // Back etched metallic edition seal
    const backC = document.createElement('canvas')
    backC.width = 512
    backC.height = 720
    const bctx = backC.getContext('2d')!
    const bGrad = bctx.createLinearGradient(0, 0, 512, 720)
    bGrad.addColorStop(0, isSP ? '#090d16' : '#0f2857')
    bGrad.addColorStop(0.5, isSP ? '#2a1b07' : '#1e3a8a')
    bGrad.addColorStop(1, '#090d16')
    bctx.fillStyle = bGrad
    bctx.fillRect(0, 0, 512, 720)
    bctx.strokeStyle = isSP || isSSR ? '#fbbf24' : 'rgba(186,230,253,0.72)'
    bctx.lineWidth = 12
    bctx.strokeRect(18, 18, 476, 684)
    bctx.textAlign = 'center'
    bctx.fillStyle = isSP ? '#fde047' : '#ffffff'
    bctx.font = '800 54px Georgia, serif'
    bctx.fillText(isSP ? 'SP · SUPREME' : 'Cogrel', 256, 300)
    bctx.fillStyle = '#93c5fd'
    bctx.font = '700 24px monospace'
    bctx.fillText(`${figure.rarity} EDITION · ${figure.code}/500`, 256, 355)
    bctx.fillStyle = '#ffffff'
    bctx.font = '700 32px system-ui, sans-serif'
    bctx.fillText(figure.name, 256, 415)
    const backTex = new THREE.CanvasTexture(backC)
    backTex.colorSpace = THREE.SRGBColorSpace

    // Layer A: Thick Bevelled Optical Crystal Block carrying the 2D Game 立绘
    const edgeMat = new THREE.MeshPhysicalMaterial({
      color: rimHex,
      roughness: 0.1,
      metalness: 0.85,
      clearcoat: 1,
    })
    const frontMat = new THREE.MeshPhysicalMaterial({
      map: artTex,
      roughness: 0.14,
      metalness: 0.16,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      iridescence: tier >= 3 ? 0.85 : 0.35,
      iridescenceIOR: 1.4,
    })
    const backMat = new THREE.MeshPhysicalMaterial({
      map: backTex,
      roughness: 0.22,
      metalness: 0.4,
      clearcoat: 0.9,
    })

    const mainSlab = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 1.98, 0.14),
      [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat],
    )
    standGroup.add(mainSlab)

    // Layer B: Floating Front Liquid-Glass Prism Shell (physically separated Z depth -> real optical parallax!)
    const frontGlass = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 2.06, 0.2),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.15,
        roughness: 0.04,
        metalness: 0.05,
        clearcoat: 1,
        depthWrite: false,
      }),
    )
    standGroup.add(frontGlass)

    // Layer C: Sculpted metallic clamping mount into the architectural plinth
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 0.26), isSP || isSSR ? matGold : matMetal)
    clamp.position.set(0, -0.99, 0)
    standGroup.add(clamp)

    addPart(standGroup)
  }

  // 4. Front Engraved Collector Plaque
  const plaqueCanvas = document.createElement('canvas')
  plaqueCanvas.width = 512
  plaqueCanvas.height = 96
  const pctx = plaqueCanvas.getContext('2d')!
  pctx.fillStyle = isSP ? '#090d16' : '#0f172a'
  pctx.fillRect(0, 0, 512, 96)
  pctx.strokeStyle = isSP || isSSR ? '#fbbf24' : '#38bdf8'
  pctx.lineWidth = 4
  pctx.strokeRect(4, 4, 504, 88)
  pctx.fillStyle = isSP || isSSR ? '#fde68a' : '#e0f2fe'
  pctx.font = '700 32px system-ui, -apple-system, sans-serif'
  pctx.textAlign = 'center'
  pctx.fillText(`${figure.code}  ${figure.name}  ·  ${figure.rarity}`, 256, 58)
  const plaqueTex = new THREE.CanvasTexture(plaqueCanvas)
  plaqueTex.colorSpace = THREE.SRGBColorSpace
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.2, 0.04),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.24, metalness: 0.5 }),
  )
  plaque.position.set(0, -1.01, 1.24)
  addPart(plaque)

  // 5. Floating Orbital Rarity Halo Rings (SR: 1 ring, S/SSR: bright gold/ruby ring, SP: twin counter-rotating diamond-gold rings!)
  if (tier >= 3) {
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.66, isSP ? 0.028 : 0.02, 10, 72),
      new THREE.MeshStandardMaterial({
        color: rimHex,
        emissive: rimHex,
        emissiveIntensity: isSP ? 1.8 : 1.15,
        roughness: 0.12,
        metalness: 0.92,
      }),
    )
    ring1.position.set(0, -0.78, 0)
    ring1.rotation.x = Math.PI / 2
    ring1.name = 'rarity-halo'
    addPart(ring1)

    if (isSP || isSSR) {
      const ring2 = new THREE.Mesh(
        new THREE.TorusGeometry(1.22, 0.018, 10, 64),
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xfbbf24,
          emissiveIntensity: isSP ? 1.9 : 1.1,
          roughness: 0.12,
          metalness: 0.95,
        }),
      )
      ring2.position.set(0, 0.45, -0.15)
      ring2.rotation.set(0.38, 0.22, 0)
      ring2.name = 'rarity-halo-2'
      addPart(ring2)
    }
  }

  return root
}
