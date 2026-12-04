import type { Figure } from '../data/figures'

/**
 * Generates an authentic, crisp 32x32 Retro Pixel-Art Game Character Portrait (Stardew / Octopath / 16-bit style)
 * used whenever a figure does not have a real photograph available.
 * Zero blur: drawn pixel-by-pixel with crisp integer blocks and pixel shading.
 */
export function drawPixelGamePortrait(
  ctx: CanvasRenderingContext2D,
  figure: Figure,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
) {
  const G = 32 // 32x32 crisp pixel grid
  const off = document.createElement('canvas')
  off.width = G
  off.height = G
  const p = off.getContext('2d')!
  p.imageSmoothingEnabled = false

  const [c1, c2, c3] = figure.palette
  const seed = figure.id

  const px = (x: number, y: number, w: number, h: number, color: string) => {
    p.fillStyle = color
    p.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h))
  }

  // 1. Dithered Retro Pixel-Game Sky / Arena Backdrop
  const bgDark = figure.rarity === 'SP' ? '#110f1d' : figure.rarity === 'SSR' ? '#1f160d' : '#132038'
  const bgMid = figure.rarity === 'SP' ? '#251d3a' : figure.rarity === 'SSR' ? '#3d2812' : '#1d3557'
  px(0, 0, G, G, bgDark)
  px(0, 12, G, 20, bgMid)
  // Classic 16-bit Bayer checkerboard dither band between sky tones
  for (let x = 0; x < G; x++) {
    if (x % 2 === 0) px(x, 11, 1, 1, bgMid)
    if (x % 2 === 1) px(x, 12, 1, 1, bgDark)
    if (x % 2 === 0) px(x, 13, 1, 1, bgDark)
  }
  // Twinkling pixel stars / arena lights
  const starCoords = [[4, 4], [26, 5], [9, 7], [22, 9], [3, 14], [28, 15]]
  starCoords.forEach(([sx, sy], idx) => {
    const col = idx % 2 === 0 ? '#fef08a' : '#bae6fd'
    px((sx + seed) % 30 + 1, sy, 1, 1, col)
  })
  // Subtle pixel architectural horizon silhouette
  px(0, 24, 7, 8, '#0b1222')
  px(2, 21, 4, 3, '#0b1222')
  px(25, 22, 7, 10, '#0b1222')
  px(27, 19, 3, 3, '#0b1222')

  // 2. Pixel Character Palette (varied skin, hair, eyes, shading)
  const skins = [
    ['#ffdfc4', '#e8b896', '#c68d68'],
    ['#f5cfa8', '#daa77c', '#b47d54'],
    ['#d99e73', '#b87b52', '#8f5936'],
    ['#a66e4a', '#855132', '#613820'],
  ]
  const [skin, skinShade, skinDeep] = skins[seed % skins.length]
  const hairs = ['#18181b', '#3b2516', '#5c3c24', '#1e293b', '#713f12', '#d4d4d8']
  const hairCol = hairs[(seed * 3) % hairs.length]
  const hairHi = '#ffffff44'

  // 3. Pixel Shoulders / Outfit / Cloak (rows 20..31)
  px(8, 22, 16, 10, c1)
  px(6, 25, 20, 7, c1)
  // Left highlight & right shadow for 16-bit pixel volume
  px(7, 25, 2, 7, c2)
  px(23, 25, 3, 7, '#0f172a88')
  // Collar / scarf / jersey V-trim
  px(12, 22, 8, 2, '#f8fafc')
  px(14, 24, 4, 5, c3)
  px(15, 29, 2, 3, c2)
  // Shoulder pixel outline
  px(5, 25, 1, 7, '#090d16')
  px(26, 25, 1, 7, '#090d16')
  px(7, 22, 1, 3, '#090d16')
  px(24, 22, 1, 3, '#090d16')

  // 4. Pixel Neck & Jawline / Head (rows 8..21)
  px(14, 20, 4, 2, skinShade)
  // Dark pixel outline around head
  px(10, 8, 12, 1, '#090d16')
  px(9, 9, 1, 10, '#090d16')
  px(22, 9, 1, 10, '#090d16')
  px(10, 19, 12, 1, '#090d16')
  // Face fill + cheek shading
  px(10, 9, 12, 10, skin)
  px(10, 17, 12, 2, skinShade)
  px(20, 10, 2, 9, skinShade)
  // Ears
  px(9, 13, 1, 3, skinShade)
  px(22, 13, 1, 3, skinDeep)

  // 5. Crisp Pixel Eyes, Brows & Expression
  px(12, 13, 2, 2, '#0f172a')
  px(12, 13, 1, 1, '#ffffff') // pixel eye catchlight
  px(18, 13, 2, 2, '#0f172a')
  px(18, 13, 1, 1, '#ffffff')
  // Subtle pixel mouth
  px(14, 17, 4, 1, skinDeep)
  // Soft blush pixel
  px(11, 15, 1, 1, '#fb718566')
  px(20, 15, 1, 1, '#fb718566')

  // 6. Sculpted Pixel Hair & Headgear
  px(9, 7, 14, 4, hairCol)
  px(10, 6, 12, 2, hairCol)
  px(9, 10, 2, 4, hairCol)
  px(21, 10, 2, 4, hairCol)
  px(11, 7, 5, 1, hairHi) // hair specular pixel streak

  if (figure.headgear === 'crown' || figure.rarity === 'SP') {
    px(10, 4, 12, 3, '#fbbf24')
    px(10, 3, 2, 1, '#fde047')
    px(15, 3, 2, 1, '#fde047')
    px(20, 3, 2, 1, '#fde047')
    px(15, 5, 2, 1, '#f43f5e')
  } else if (figure.headgear === 'cap') {
    px(9, 6, 14, 3, c2)
    px(8, 8, 17, 2, c1)
  } else if (figure.headgear === 'headband') {
    px(9, 9, 14, 2, c3)
  } else if (figure.headgear === 'glasses') {
    px(11, 12, 4, 3, '#0f172a')
    px(17, 12, 4, 3, '#0f172a')
    px(12, 13, 2, 1, '#38bdf8')
    px(18, 13, 2, 1, '#38bdf8')
    px(15, 13, 2, 1, '#0f172a')
  } else if (figure.headgear === 'headphones') {
    px(8, 11, 2, 5, c3)
    px(22, 11, 2, 5, c3)
    px(10, 5, 12, 1, '#94a3b8')
  } else if (figure.headgear === 'beret' || figure.headgear === 'hat') {
    px(8, 5, 16, 3, c1)
    px(10, 4, 10, 2, c2)
  }

  // 7. Iconic Pixel Prop in Lower-Right Corner (rows 21..29, cols 23..30)
  if (figure.prop === 'basketball') {
    px(24, 22, 5, 5, '#ea580c')
    px(25, 21, 3, 7, '#ea580c')
    px(24, 24, 5, 1, '#1e293b')
    px(26, 21, 1, 7, '#1e293b')
  } else if (figure.prop === 'football') {
    px(24, 22, 5, 5, '#f8fafc')
    px(25, 23, 2, 2, '#0f172a')
    px(27, 25, 2, 2, '#0f172a')
  } else if (figure.prop === 'mic') {
    px(25, 21, 3, 3, '#cbd5e1')
    px(26, 24, 1, 5, '#475569')
  } else if (figure.prop === 'trophy') {
    px(24, 21, 5, 3, '#fbbf24')
    px(26, 24, 1, 3, '#f59e0b')
    px(24, 27, 5, 1, '#fbbf24')
  } else if (figure.prop === 'scroll') {
    px(24, 22, 5, 6, '#fef3c7')
    px(24, 22, 5, 1, '#b45309')
    px(24, 27, 5, 1, '#b45309')
  } else if (figure.prop === 'atom') {
    px(25, 23, 3, 3, '#38bdf8')
    px(26, 24, 1, 1, '#ffffff')
  } else {
    px(25, 22, 3, 5, c3)
    px(26, 23, 1, 3, '#ffffff')
  }

  // Blit crisp nearest-neighbor onto destination canvas (zero blur!)
  ctx.save()
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(off, dx, dy, dw, dh)
  ctx.restore()
}

const pixelUrlCache = new Map<number, string>()

/** Returns a cached crisp PNG data URL of the figure's 32x32 pixel-game portrait for <img> tags */
export function getPixelPortraitDataUrl(figure: Figure): string {
  const hit = pixelUrlCache.get(figure.id)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  drawPixelGamePortrait(ctx, figure, 0, 0, 256, 256)
  const url = c.toDataURL('image/png')
  pixelUrlCache.set(figure.id, url)
  return url
}
