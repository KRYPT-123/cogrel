import * as THREE from 'three'
import { RARITY_META, SP_FIGURES, type Figure } from '../data/figures'
import { drawPixelGamePortrait } from './pixelPortrait'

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

/**
 * Redesigned High-Taste Luxury Collector Blind-Box Textures (Rimowa / Apple / Gallery Atelier aesthetic):
 * Deep frosted satin obsidian-navy / smoked-amethyst / celadon-slate with fine vertical optical glass flutes,
 * razor-thin metallic foil borders, and minimalist embossed editorial typography.
 */
export function createCrystalBoxTextures(packName: string, packBadge: string, accent: string) {
  const mk = (w: number, h: number) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return { c, ctx: c.getContext('2d')! }
  }

  // Determine luxury foil trim tone per pack
  const isGoldTrim = accent === '#115e59'
  const foilColor = isGoldTrim ? '#f3d69b' : '#e2ecff'
  const darkBase = accent === '#4c1d95' ? '#161126' : accent === '#115e59' ? '#0e2426' : '#0d1b33'
  const midTone = accent === '#4c1d95' ? '#2e1d52' : accent === '#115e59' ? '#174242' : '#18345c'

  const drawFlutedLuxuryBase = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, midTone)
    g.addColorStop(0.45, darkBase)
    g.addColorStop(1, '#080e1a')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)

    // Subtle Rimowa-inspired architectural fluted satin ribs
    for (let x = 0; x < w; x += 14) {
      const rib = ctx.createLinearGradient(x, 0, x + 14, 0)
      rib.addColorStop(0, 'rgba(255,255,255,0.035)')
      rib.addColorStop(0.5, 'rgba(255,255,255,0)')
      rib.addColorStop(1, 'rgba(0,0,0,0.08)')
      ctx.fillStyle = rib
      ctx.fillRect(x, 0, 14, h)
    }

    // Soft studio silk diagonal highlight
    const sheen = ctx.createLinearGradient(0, 0, w * 0.85, h * 0.85)
    sheen.addColorStop(0, 'rgba(255,255,255,0.18)')
    sheen.addColorStop(0.35, 'rgba(255,255,255,0.03)')
    sheen.addColorStop(0.7, 'rgba(255,255,255,0)')
    sheen.addColorStop(1, 'rgba(186,230,253,0.09)')
    ctx.fillStyle = sheen
    ctx.fillRect(0, 0, w, h)
  }

  // 1. Front Luxury Face
  const front = mk(640, 520)
  {
    const { ctx } = front
    drawFlutedLuxuryBase(ctx, 640, 520)

    // Razor-thin metallic inner frame + corner registration ticks
    ctx.strokeStyle = `${foilColor}66`
    ctx.lineWidth = 2
    roundRectPath(ctx, 26, 26, 588, 468, 22)
    ctx.stroke()

    ctx.strokeStyle = `${foilColor}cc`
    ctx.lineWidth = 2
    const ticks = [[44, 44], [596, 44], [44, 476], [596, 476]]
    for (const [tx, ty] of ticks) {
      ctx.beginPath()
      ctx.moveTo(tx - 8, ty); ctx.lineTo(tx + 8, ty)
      ctx.moveTo(tx, ty - 8); ctx.lineTo(tx, ty + 8)
      ctx.stroke()
    }

    // Top minimal header
    ctx.fillStyle = `${foilColor}cc`
    ctx.font = '600 16px system-ui, -apple-system, sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText('COGREL ATELIER · VOL.01', 56, 72)

    ctx.textAlign = 'right'
    ctx.fillStyle = foilColor
    ctx.font = '600 15px system-ui, sans-serif'
    ctx.fillText(packBadge, 584, 72)

    // Center sculptural monogram & refined editorial serif brand
    ctx.save()
    ctx.translate(320, 248)
    // Subtle translucent ring crest
    ctx.beginPath()
    ctx.arc(0, -18, 92, 0, Math.PI * 2)
    ctx.strokeStyle = `${foilColor}38`
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, -18, 76, 0, Math.PI * 2)
    ctx.strokeStyle = `${foilColor}22`
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.fillStyle = '#ffffff'
    ctx.shadowColor = 'rgba(0,0,0,0.45)'
    ctx.shadowBlur = 20
    ctx.font = '700 68px Georgia, "Times New Roman", serif'
    ctx.fillText('Cogrel', 0, 2)
    ctx.shadowBlur = 0

    ctx.fillStyle = foilColor
    ctx.font = '500 20px system-ui, -apple-system, sans-serif'
    ctx.fillText(packName, 0, 44)

    ctx.fillStyle = 'rgba(226,232,240,0.58)'
    ctx.font = '600 13px monospace'
    ctx.fillText('COLLECTOR EDITION · 500 WORLD LEGENDS', 0, 74)
    ctx.restore()

    // Bottom specs hairline
    ctx.strokeStyle = `${foilColor}33`
    ctx.beginPath()
    ctx.moveTo(56, 434); ctx.lineTo(584, 434)
    ctx.stroke()

    ctx.textAlign = 'left'
    ctx.fillStyle = 'rgba(226,232,240,0.72)'
    ctx.font = '600 13.5px monospace'
    ctx.fillText('N · R · SR · S · SSR · SP', 56, 464)
    ctx.textAlign = 'right'
    ctx.fillStyle = foilColor
    ctx.fillText('1 FIGURE + 1 HOLO CARD', 584, 464)
  }

  // 2. Side Face (minimalist luxury seal)
  const side = mk(480, 520)
  {
    const { ctx } = side
    drawFlutedLuxuryBase(ctx, 480, 520)
    ctx.strokeStyle = `${foilColor}44`
    ctx.lineWidth = 2
    roundRectPath(ctx, 24, 24, 432, 472, 20)
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.fillStyle = `${foilColor}aa`
    ctx.font = '600 14px monospace'
    ctx.fillText('EDITION NO. 001 — 500', 240, 70)

    ctx.beginPath()
    ctx.arc(240, 256, 62, 0, Math.PI * 2)
    ctx.strokeStyle = `${foilColor}77`
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 52px Georgia, serif'
    ctx.fillText('C', 240, 274)

    ctx.fillStyle = 'rgba(226,232,240,0.62)'
    ctx.font = '600 13px monospace'
    ctx.fillText('LIMITED 30 SP LEGENDS', 240, 464)
  }

  // 3. Lid Front Face
  const lidFront = mk(640, 180)
  {
    const { ctx } = lidFront
    drawFlutedLuxuryBase(ctx, 640, 180)
    ctx.fillStyle = 'rgba(255,255,255,0.06)'
    ctx.fillRect(0, 0, 640, 36)
    ctx.textAlign = 'center'
    ctx.fillStyle = foilColor
    ctx.font = '600 20px system-ui, sans-serif'
    ctx.fillText('F I G U R E   ·   B O X', 320, 102)
  }

  // 4. Lid Top Embossed Monogram Face
  const lidTop = mk(640, 520)
  {
    const { ctx } = lidTop
    drawFlutedLuxuryBase(ctx, 640, 520)
    ctx.strokeStyle = `${foilColor}66`
    ctx.lineWidth = 2.5
    roundRectPath(ctx, 28, 28, 584, 464, 28)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(320, 260, 82, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.06)'
    ctx.fill()
    ctx.strokeStyle = foilColor
    ctx.lineWidth = 2.5
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 72px Georgia, serif'
    ctx.fillText('C', 320, 284)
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

/** Card Back Texture (matching 00:08 refined midnight sapphire geometric guilloché) */
export function createCardBackTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 1080
  const ctx = c.getContext('2d')!

  const bg = ctx.createLinearGradient(0, 0, 768, 1080)
  bg.addColorStop(0, '#0d1f44')
  bg.addColorStop(0.5, '#152e63')
  bg.addColorStop(1, '#08132b')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 768, 1080)

  ctx.strokeStyle = 'rgba(203,225,255,0.42)'
  ctx.lineWidth = 3
  roundRectPath(ctx, 30, 30, 708, 1020, 34)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'
  ctx.lineWidth = 1.5
  roundRectPath(ctx, 46, 46, 676, 988, 24)
  ctx.stroke()

  ctx.save()
  ctx.translate(384, 540)
  ctx.strokeStyle = 'rgba(203,225,255,0.22)'
  ctx.lineWidth = 2
  for (let i = 0; i < 24; i++) {
    ctx.rotate((Math.PI * 2) / 24)
    ctx.beginPath()
    ctx.ellipse(0, 98, 52, 152, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(0, 0, 126, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(13, 31, 68, 0.88)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(224,242,254,0.65)'
  ctx.lineWidth = 2.5
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.fillStyle = '#ffffff'
  ctx.font = '700 60px Georgia, serif'
  ctx.fillText('Cogrel', 0, 12)
  ctx.fillStyle = '#a5c8ff'
  ctx.font = '600 18px system-ui, sans-serif'
  ctx.fillText('FIGURE · BOX', 0, 46)
  ctx.restore()

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/**
 * Full-bleed Sleek Frameless 2D Game-Art Card Canvas (768x1080) used during Stage 3 3D flip
 * and as the optical crystal standee artwork! Zero clunky thick boxes — pure luxury gallery typography.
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
  const [c1, c2, c3] = figure.palette
  const meta = RARITY_META[figure.rarity]
  const tier = meta.tier
  const isSP = figure.rarity === 'SP'
  const isSSR = figure.rarity === 'SSR'

  // 1. Rich full-bleed atmospheric 2D game splash background
  const bg = ctx.createLinearGradient(0, 0, w, h)
  if (isSP) {
    bg.addColorStop(0, '#0a0d16'); bg.addColorStop(0.5, '#1d162b'); bg.addColorStop(1, '#120e09')
  } else if (isSSR) {
    bg.addColorStop(0, '#1a1208'); bg.addColorStop(0.55, '#3b1e06'); bg.addColorStop(1, '#0d1526')
  } else if (figure.rarity === 'S') {
    bg.addColorStop(0, '#1d0a16'); bg.addColorStop(0.55, '#420c24'); bg.addColorStop(1, '#0e172a')
  } else if (figure.rarity === 'SR') {
    bg.addColorStop(0, '#140f2d'); bg.addColorStop(0.55, '#2b195e'); bg.addColorStop(1, '#0d1b33')
  } else if (figure.rarity === 'R') {
    bg.addColorStop(0, '#0a1e38'); bg.addColorStop(0.55, '#123a63'); bg.addColorStop(1, '#0c1729')
  } else {
    bg.addColorStop(0, '#172233'); bg.addColorStop(0.55, '#263850'); bg.addColorStop(1, '#101926')
  }
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // 2. Real Portrait (clean luxury editorial photography) OR Retro Pixel-Game Portrait Fallback!
  if (portraitImg && portraitImg.naturalWidth > 40) {
    const iw = portraitImg.naturalWidth
    const ih = portraitImg.naturalHeight
    const sc = Math.max(w / iw, h / ih)
    const dw = iw * sc
    const dh = ih * sc
    ctx.drawImage(portraitImg, (w - dw) / 2, Math.min(0, (h - dh) * 0.14), dw, dh)
  } else {
    // Crisp 32x32 Retro Pixel-Art Game Portrait (nearest-neighbor, zero blur!)
    drawPixelGamePortrait(ctx, figure, 0, 0, w, w)
    const lowerFill = ctx.createLinearGradient(0, w - 40, 0, h)
    lowerFill.addColorStop(0, '#132038')
    lowerFill.addColorStop(1, '#080d18')
    ctx.fillStyle = lowerFill
    ctx.fillRect(0, w - 2, w, h - w + 2)
  }

  // 3. Smooth feathered cinematic bottom vignette (NO boxy opaque rectangle!)
  const vigTop = ctx.createLinearGradient(0, 0, 0, 220)
  vigTop.addColorStop(0, 'rgba(8,13,24,0.58)')
  vigTop.addColorStop(1, 'rgba(8,13,24,0)')
  ctx.fillStyle = vigTop
  ctx.fillRect(0, 0, w, 220)

  const vigBot = ctx.createLinearGradient(0, h - 420, 0, h)
  vigBot.addColorStop(0, 'rgba(8,13,24,0)')
  vigBot.addColorStop(0.45, 'rgba(8,13,24,0.62)')
  vigBot.addColorStop(1, 'rgba(8,13,24,0.95)')
  ctx.fillStyle = vigBot
  ctx.fillRect(0, h - 420, w, 420)

  // 4. Razor-thin luxury metallic bezel hairline (1.5px-3px, ultra-refined!)
  const accentStroke = isSP ? '#fde047' : isSSR ? '#fbbf24' : figure.rarity === 'S' ? '#fb7185' : figure.rarity === 'SR' ? '#c4b5fd' : figure.rarity === 'R' ? '#7dd3fc' : '#e2e8f0'
  ctx.strokeStyle = `${accentStroke}cc`
  ctx.lineWidth = tier >= 5 ? 4 : 2.5
  roundRectPath(ctx, 20, 20, w - 40, h - 40, 28)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(255,255,255,0.28)'
  ctx.lineWidth = 1.2
  roundRectPath(ctx, 32, 32, w - 64, h - 64, 20)
  ctx.stroke()

  // 5. Minimalist editorial top row
  ctx.textAlign = 'left'
  ctx.fillStyle = accentStroke
  ctx.font = '800 32px Georgia, serif'
  ctx.fillText(figure.rarity, 54, 82)
  ctx.fillStyle = 'rgba(255,255,255,0.82)'
  ctx.font = '600 18px monospace'
  const spIdx = isSP ? SP_FIGURES.findIndex((x) => x.id === figure.id) + 1 : 0
  ctx.fillText(isSP ? `SUPREME ${String(spIdx).padStart(2, '0')}/30` : `${figure.categoryLabel} · ${figure.code}`, 54, 110)

  ctx.textAlign = 'right'
  ctx.fillStyle = accentStroke
  ctx.font = '700 20px system-ui, sans-serif'
  ctx.fillText('★'.repeat(tier), w - 54, 80)
  ctx.fillStyle = 'rgba(226,232,240,0.72)'
  ctx.font = '600 15px monospace'
  ctx.fillText('COGREL ATELIER', w - 54, 108)

  // 6. Clean floating bottom editorial typography
  ctx.textAlign = 'left'
  ctx.fillStyle = '#ffffff'
  ctx.font = '800 56px system-ui, -apple-system, sans-serif'
  ctx.fillText(figure.name, 54, h - 122)

  ctx.fillStyle = accentStroke
  ctx.font = '600 24px system-ui, -apple-system, sans-serif'
  ctx.fillText(`${figure.alias}`, 54, h - 78)

  ctx.fillStyle = 'rgba(226,232,240,0.65)'
  ctx.font = '600 16px monospace'
  ctx.textAlign = 'right'
  ctx.fillText(`${figure.code} / 500`, w - 54, h - 78)

  // Subtle accent bar
  ctx.fillStyle = c3
  ctx.fillRect(54, h - 54, 72, 3)
}

/**
 * 1:1 FAITHFUL RECREATION OF THE REFERENCE VIDEO'S ARCHITECTURAL DIORAMA PEDESTAL (00:12-00:16)!
 * - Organic jagged-edge stepped concrete-grey stone slab
 * - Left foreground: 5-step broken architectural staircase
 * - Center: Twin side-by-side concrete/stone monolith plinth blocks with hairline seam
 * - Right background: 7-course staggered crumbling stone brick ruin tower
 * - Front-right accent: Slender weathered steel girder/rebar column + curved hanging cable wire
 * - Foreground details: Flat masonry pavers & tiny bevelled rubble pebbles
 */
export function buildFigureDiorama(
  figure: Figure,
  portraitImg?: HTMLImageElement | null,
  hasCustomGlb = false,
): THREE.Group {
  const root = new THREE.Group()
  const rand = mulberry32(figure.id * 2654435761)
  const isSP = figure.rarity === 'SP'
  const isSSR = figure.rarity === 'SSR'
  const tier = RARITY_META[figure.rarity].tier

  // Exact cool architectural matte-stone palette from reference video 00:13!
  // (SP adds a subtle obsidian-silver museum prestige finish; SSR adds warm limestone-gold trim)
  const matLight = new THREE.MeshStandardMaterial({
    color: isSP ? 0xcbd5e1 : 0xd0d6df,
    roughness: 0.84,
    metalness: 0.04,
  })
  const matMid = new THREE.MeshStandardMaterial({
    color: isSP ? 0x94a3b8 : 0xb2bac6,
    roughness: 0.88,
    metalness: 0.05,
  })
  const matDark = new THREE.MeshStandardMaterial({
    color: isSP ? 0x64748b : 0x8d97a6,
    roughness: 0.9,
    metalness: 0.06,
  })
  const matSteel = new THREE.MeshStandardMaterial({
    color: 0x5c6675,
    roughness: 0.48,
    metalness: 0.72,
  })
  const matAccent = new THREE.MeshStandardMaterial({
    color: isSP ? 0xfbbf24 : isSSR ? 0xf59e0b : 0x94a3b8,
    roughness: 0.22,
    metalness: 0.88,
  })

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

  // =========================================================================
  // 1. ORGANIC JAGGED-EDGE INTERLOCKING VOXEL STONE BASE (exact 00:13 shape!)
  // =========================================================================
  const basePlates: [number, number, number, number, number, number, THREE.Material][] = [
    // [x, y, z, w, h, d, mat]
    [0, -1.02, 0.04, 3.65, 0.16, 1.92, matDark],
    [-0.12, -1.02, 0.08, 3.25, 0.16, 2.24, matDark],
    [0.08, -1.02, -0.06, 2.85, 0.16, 2.38, matDark],
    [0, -0.89, 0.04, 3.42, 0.12, 1.76, matMid],
    [-0.08, -0.89, 0.08, 2.98, 0.12, 2.06, matLight],
    [0.14, -0.89, -0.08, 2.56, 0.12, 2.18, matLight],
    // Stepped jagged outer stone edge chunks around rim (exact organic silhouette of 00:13!)
    [-1.78, -0.96, 0.42, 0.36, 0.14, 0.56, matMid],
    [-1.62, -0.96, -0.52, 0.44, 0.14, 0.52, matDark],
    [1.76, -0.96, 0.28, 0.34, 0.14, 0.64, matMid],
    [1.56, -0.96, -0.68, 0.48, 0.14, 0.46, matDark],
    [-0.45, -0.96, 1.12, 0.88, 0.12, 0.24, matMid],
    [0.58, -0.96, 1.08, 0.72, 0.12, 0.26, matMid],
  ]
  for (const [x, y, z, w, h, d, m] of basePlates) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
    p.position.set(x, y, z)
    addPart(p)
  }

  // =========================================================================
  // 2. LEFT FOREGROUND 5-STEP CRUMBLING ARCHITECTURAL STAIRCASE (exact 00:13!)
  // =========================================================================
  for (let s = 0; s < 5; s++) {
    const w = 1.02 - s * 0.12
    const d = 0.24
    const step = new THREE.Mesh(new THREE.BoxGeometry(w, 0.11, d), s % 2 === 0 ? matLight : matMid)
    step.position.set(-1.14 - s * 0.03, -0.78 + s * 0.105, 0.68 - s * 0.21)
    addPart(step)
    // Side stair cheek masonry block
    if (s < 4) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11 + s * 0.1, 0.22), matMid)
      cheek.position.set(-1.62 + s * 0.02, -0.78 + (s * 0.1) / 2, 0.58 - s * 0.2)
      addPart(cheek)
    }
  }
  // Upper landing stone pad behind the left stairs
  const landing = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.52, 0.68), matMid)
  landing.position.set(-1.18, -0.58, -0.46)
  addPart(landing)

  // =========================================================================
  // 3. CENTER TWIN CONCRETE MONOLITH BENCH BLOCKS (exact 00:13 centerpiece!)
  // =========================================================================
  const leftBlock = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.54, 0.62), matLight)
  leftBlock.position.set(-0.34, -0.56, 0.04)
  addPart(leftBlock)

  const rightBlock = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.54, 0.62), matLight)
  rightBlock.position.set(0.32, -0.56, 0.04)
  addPart(rightBlock)

  // Low foreground flat stone curb right in front of center blocks
  const frontCurb = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 0.42), matMid)
  frontCurb.position.set(-0.01, -0.79, 0.56)
  addPart(frontCurb)

  // =========================================================================
  // 4. RIGHT BACKGROUND STAGGERED RUINED BRICK TOWER (7 courses — exact 00:13!)
  // =========================================================================
  const towerSpec: [number, number, number][] = [
    // [x, z, courses]
    [0.54, -0.64, 2],
    [0.86, -0.68, 5],
    [1.18, -0.66, 7],
    [1.48, -0.48, 5],
    [1.56, -0.14, 3],
    [1.18, -0.34, 4],
    [0.86, -0.36, 3],
  ]
  for (const [cx, cz, courses] of towerSpec) {
    for (let k = 0; k < courses; k++) {
      const bw = 0.31 + (rand() - 0.5) * 0.03
      const bh = 0.27
      const bd = 0.31 + (rand() - 0.5) * 0.03
      const brick = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, bd),
        (k + Math.round(cx * 3)) % 3 === 0 ? matMid : matLight,
      )
      brick.position.set(cx + (rand() - 0.5) * 0.03, -0.7 + k * 0.28, cz + (rand() - 0.5) * 0.03)
      addPart(brick)
    }
  }

  // =========================================================================
  // 5. ICONIC WEATHRED STEEL REBAR COLUMN & COILED CABLE (exact 00:13 detail!)
  // =========================================================================
  const steelPole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 1.98, 8), matSteel)
  steelPole.position.set(1.06, 0.16, 0.24)
  steelPole.rotation.set(0.04, 0, 0.07)
  addPart(steelPole)

  // Cross rebar truss ticks along column
  for (let t = 0; t < 5; t++) {
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.03), matSteel)
    tick.position.set(1.09 - t * 0.02, -0.42 + t * 0.32, 0.24)
    tick.rotation.z = 0.35
    addPart(tick)
  }

  // Curved steel cable loop trailing down from rebar column onto foreground stone slab (00:13!)
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.04, 0.72, 0.25),
    new THREE.Vector3(0.92, 0.15, 0.32),
    new THREE.Vector3(1.12, -0.35, 0.44),
    new THREE.Vector3(1.02, -0.78, 0.68),
    new THREE.Vector3(0.68, -0.81, 0.86),
  ])
  const cableMesh = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 28, 0.016, 6, false), matSteel)
  addPart(cableMesh)

  // Scattered small masonry pebbles & pavers around foreground (exact 00:13 polish!)
  const pebbles: [number, number, number, number][] = [
    [-0.58, 0.88, 0.16, 0.07], [-0.28, 0.94, 0.11, 0.05], [0.24, 0.92, 0.18, 0.06],
    [0.86, 0.78, 0.14, 0.07], [1.34, 0.62, 0.19, 0.08], [-1.32, 0.86, 0.14, 0.06],
    [0.52, 0.72, 0.12, 0.05], [-0.84, 0.82, 0.13, 0.06],
  ]
  for (const [px, pz, pw, ph] of pebbles) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, pw * 0.85), matLight)
    p.position.set(px, -0.8 + ph / 2, pz)
    p.rotation.y = rand() * Math.PI
    addPart(p)
  }

  // =========================================================================
  // 6. CENTERPIECE FIGURE ON THE TWIN PLINTH (Real .glb OR Frameless Crystal 2D 立绘)
  // =========================================================================
  if (!hasCustomGlb) {
    const standGroup = new THREE.Group()
    standGroup.position.set(-0.01, 0.66, 0.04)

    const artC = document.createElement('canvas')
    renderCollectorCardCanvas(artC, figure, portraitImg ?? null)
    const artTex = new THREE.CanvasTexture(artC)
    artTex.colorSpace = THREE.SRGBColorSpace
    artTex.anisotropy = 4

    const backTex = createCardBackTexture()

    const edgeMat = new THREE.MeshPhysicalMaterial({
      color: isSP ? 0xfbbf24 : isSSR ? 0xf59e0b : 0xe2e8f0,
      roughness: 0.12,
      metalness: 0.88,
      clearcoat: 1,
    })
    const frontMat = new THREE.MeshPhysicalMaterial({
      map: artTex,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    })
    const backMat = new THREE.MeshPhysicalMaterial({
      map: backTex,
      roughness: 0.2,
      metalness: 0.35,
      clearcoat: 0.9,
    })

    // Sleek crystal-acrylic sculptural slab seated cleanly into the twin stone blocks
    const crystalSlab = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 1.9, 0.11),
      [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat],
    )
    standGroup.add(crystalSlab)

    // Thin brushed-metal mounting shoe locking into the concrete monolith
    const mount = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 0.18), isSP || isSSR ? matAccent : matSteel)
    mount.position.set(0, -0.95, 0)
    standGroup.add(mount)

    addPart(standGroup)
  }

  // Subtle floating museum halo ONLY for SSR & SP so N/R/SR/S stay ultra-clean like 00:13!
  if (tier >= 5) {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.74, isSP ? 0.022 : 0.016, 10, 72),
      new THREE.MeshStandardMaterial({
        color: isSP ? 0xfde047 : 0xfbbf24,
        emissive: isSP ? 0xf59e0b : 0xd97706,
        emissiveIntensity: isSP ? 1.4 : 0.9,
        roughness: 0.15,
        metalness: 0.92,
      }),
    )
    halo.position.set(0, -0.82, 0)
    halo.rotation.x = Math.PI / 2
    halo.name = 'rarity-halo'
    addPart(halo)
  }

  return root
}
