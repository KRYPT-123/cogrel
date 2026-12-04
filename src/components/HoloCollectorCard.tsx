import { useEffect, useMemo, useRef, useState } from 'react'
import { RARITY_META, SP_FIGURES, type Figure } from '../data/figures'
import { getPixelPortraitDataUrl } from '../lib/pixelPortrait'

type Props = {
  figure: Figure
  portraitUrl: string
  zoom: number
}

/**
 * Retina-Crisp Luxury 2D Game-Art Lenticular Collector Card inspired by GitHub's simeydotme/pokemon-cards-css (8.5k+ stars).
 * Uses pure smooth optical light-and-shadow (光影: radial spotlight + silky liquid sheen + fine lenticular refraction)
 * with ZERO pixelated dot noise, scaling elegantly from N (refined pearl satin) up to SP (black-gold diamond supreme).
 */
export function HoloCollectorCard({ figure, portraitUrl, zoom }: Props) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [imgOk, setImgOk] = useState(true)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 35, active: false })
  const pixelFallback = useMemo(() => getPixelPortraitDataUrl(figure), [figure])

  useEffect(() => {
    setImgOk(true)
  }, [figure.id, portraitUrl])

  const meta = RARITY_META[figure.rarity]
  const tier = meta.tier // 1..6
  const isSP = figure.rarity === 'SP'
  const isSSR = figure.rarity === 'SSR'
  const isS = figure.rarity === 'S'
  const isSR = figure.rarity === 'SR'
  const isR = figure.rarity === 'R'
  const [c1, c2, c3] = figure.palette
  const spIndex = isSP ? SP_FIGURES.findIndex((f) => f.id === figure.id) + 1 : 0

  // Sleek precision rim & light color palette per tier (even N is refined gallery-grade!)
  const rimGradient = isSP
    ? 'linear-gradient(135deg, #fef08a 0%, #f59e0b 25%, #f472b6 50%, #38bdf8 75%, #fef08a 100%)'
    : isSSR
      ? 'linear-gradient(135deg, #fef9c3 0%, #f59e0b 50%, #fde047 100%)'
      : isS
        ? 'linear-gradient(135deg, #ffe4e6 0%, #f43f5e 52%, #a855f7 100%)'
        : isSR
          ? 'linear-gradient(135deg, #ede9fe 0%, #8b5cf6 52%, #38bdf8 100%)'
          : isR
            ? 'linear-gradient(135deg, #e0f2fe 0%, #0ea5e9 52%, #2dd4bf 100%)'
            : 'linear-gradient(135deg, #f8fafc 0%, #94a3b8 50%, #e2e8f0 100%)'

  const accentText = isSP
    ? '#fde047'
    : isSSR
      ? '#fbbf24'
      : isS
        ? '#fda4af'
        : isSR
          ? '#d8b4fe'
          : isR
            ? '#7dd3fc'
            : '#e2e8f0'

  const holoAngle = 115 + (tilt.mx - 50) * 1.15
  const holoPosX = 50 + (tilt.mx - 50) * 1.3
  const holoPosY = 50 + (tilt.my - 50) * 1.3

  return (
    <div
      className="flex items-center justify-center py-2 select-none"
      style={{ perspective: '1300px' }}
    >
      <div
        ref={cardRef}
        onPointerMove={(e) => {
          const el = cardRef.current
          if (!el) return
          const r = el.getBoundingClientRect()
          const px = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100))
          const py = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100))
          setTilt({
            rx: ((py - 50) / 50) * -14,
            ry: ((px - 50) / 50) * 16,
            mx: px,
            my: py,
            active: true,
          })
        }}
        onPointerLeave={() => setTilt({ rx: 0, ry: 0, mx: 50, my: 35, active: false })}
        style={{
          transform: `scale(${zoom}) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: tilt.active
            ? 'transform 90ms cubic-bezier(0.22, 1, 0.36, 1)'
            : 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1)',
          transformStyle: 'preserve-3d',
          background: rimGradient,
          boxShadow: isSP
            ? '0 28px 70px -16px rgba(15,23,42,0.65), 0 0 42px -8px rgba(251,191,36,0.55)'
            : isSSR
              ? '0 26px 64px -16px rgba(15,23,42,0.58), 0 0 34px -8px rgba(245,158,11,0.45)'
              : '0 24px 56px -16px rgba(11,31,51,0.48)',
        }}
        className="relative h-[406px] w-[286px] rounded-[24px] p-[2px] sm:h-[446px] sm:w-[314px]"
      >
        {/* Inner Full-Bleed Card Sheet */}
        <div
          className="relative h-full w-full overflow-hidden rounded-[22px] bg-[#0b1322]"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Layer 1: Clean Real Portrait OR Crisp Retro Pixel-Game Character Portrait Fallback */}
          <div
            className="absolute inset-[-10px] transition-transform duration-150 ease-out"
            style={{
              transform: `translate3d(${(tilt.mx - 50) * -0.14}px, ${(tilt.my - 50) * -0.14}px, 0) scale(1.04)`,
              background: `linear-gradient(160deg, #132038 0%, ${c1}88 50%, #09111f 100%)`,
            }}
          >
            {imgOk ? (
              <img
                src={portraitUrl}
                alt={figure.name}
                onError={() => setImgOk(false)}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <img
                src={pixelFallback}
                alt={`${figure.name} 像素风`}
                className="h-full w-full object-cover object-top"
                style={{ imageRendering: 'pixelated' }}
              />
            )}
          </div>

          {/* Layer 2: Smooth Optical Lenticular Grating (光栅栏) — silky fine vertical prism sheen, ZERO dots! */}
          {tier >= 2 && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(255,255,255,0.12) 0px, rgba(255,255,255,0.12) 1px, transparent 1px, transparent 3.5px)',
                backgroundPosition: `${(tilt.mx - 50) * 0.45}px 0`,
                opacity: tier >= 5 ? 0.55 : tier >= 3 ? 0.38 : 0.22,
                mixBlendMode: 'overlay',
              }}
            />
          )}

          {/* Layer 3: Silky Holographic Liquid Rainbow Foil (pokemon-cards-css color-dodge光影, ZERO dots!) */}
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              backgroundImage: isSP
                ? `linear-gradient(${holoAngle}deg, transparent 12%, rgba(254,240,138,0.45) 30%, rgba(244,114,182,0.42) 46%, rgba(56,189,248,0.48) 60%, rgba(167,243,208,0.38) 74%, transparent 88%)`
                : isSSR
                  ? `linear-gradient(${holoAngle}deg, transparent 16%, rgba(254,240,138,0.46) 38%, rgba(251,146,60,0.38) 52%, rgba(253,224,71,0.42) 66%, transparent 86%)`
                  : isS
                    ? `linear-gradient(${holoAngle}deg, transparent 20%, rgba(253,164,175,0.38) 42%, rgba(192,132,252,0.34) 58%, transparent 82%)`
                    : isSR
                      ? `linear-gradient(${holoAngle}deg, transparent 22%, rgba(196,181,253,0.35) 45%, rgba(125,211,252,0.32) 60%, transparent 82%)`
                      : isR
                        ? `linear-gradient(${holoAngle}deg, transparent 26%, rgba(125,211,252,0.32) 50%, transparent 74%)`
                        : `linear-gradient(${holoAngle}deg, transparent 30%, rgba(255,255,255,0.22) 50%, transparent 70%)`,
              backgroundSize: '200% 200%',
              backgroundPosition: `${holoPosX}% ${holoPosY}%`,
              mixBlendMode: 'color-dodge',
              opacity: tilt.active ? (0.55 + tier * 0.08) : (0.28 + tier * 0.06),
            }}
          />

          {/* Layer 4: Smooth Studio Radial Spotlight Glare (光影追踪鼠标 1:1) */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle 220px at ${tilt.mx}% ${tilt.my}%, rgba(255,255,255,${0.32 + tier * 0.04}) 0%, rgba(255,255,255,0.08) 42%, transparent 76%)`,
              mixBlendMode: 'soft-light',
            }}
          />

          {/* Layer 5: Precision Hairline Inner Bezel & Minimalist Editorial Overlay */}
          <div className="pointer-events-none absolute inset-[8px] rounded-[16px] ring-1 ring-white/25" />

          {/* Top Feather Vignette + Minimalist Rarity Crest */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between px-4 pb-8 pt-3.5"
            style={{ background: 'linear-gradient(180deg, rgba(7,12,24,0.72) 0%, rgba(7,12,24,0) 100%)' }}
          >
            <div>
              <div className="flex items-center gap-1.5">
                <span
                  className="font-display text-[21px] font-black leading-none tracking-tight drop-shadow"
                  style={{ color: accentText }}
                >
                  {figure.rarity}
                </span>
                {isSP && (
                  <span className="rounded-full bg-amber-400/20 px-2 py-0.5 font-mono text-[9.5px] font-bold tracking-wider text-amber-200 ring-1 ring-amber-300/45">
                    SP-{String(spIndex).padStart(2, '0')}/30
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[10px] font-medium tracking-[0.16em] text-white/75 uppercase">
                {figure.categoryLabel} · {figure.code}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] tracking-[0.12em]" style={{ color: accentText }}>
                {'★'.repeat(tier)}
              </p>
              <p className="mt-0.5 font-mono text-[9px] tracking-[0.2em] text-white/60">COGREL</p>
            </div>
          </div>

          {/* Vertical Subtle Side Archive Stamp */}
          <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 [writing-mode:vertical-rl]">
            <span className="font-mono text-[8.5px] font-semibold tracking-[0.24em] text-white/45 uppercase">
              ATELIER ARCHIVE // {figure.code} // {figure.rarity}
            </span>
          </div>

          {/* Bottom Feathered Cinematic Glass Footer (NO clunky opaque rectangle!) */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 px-4 pb-4 pt-16"
            style={{
              background: 'linear-gradient(180deg, rgba(7,12,24,0) 0%, rgba(7,12,24,0.68) 46%, rgba(7,12,24,0.94) 100%)',
            }}
          >
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <h3 className="truncate font-display text-[26px] font-bold leading-tight tracking-tight text-white drop-shadow">
                  {figure.name}
                </h3>
                <p className="mt-0.5 truncate text-[12px] font-medium" style={{ color: accentText }}>
                  {figure.alias}
                </p>
              </div>
              <span className="shrink-0 font-mono text-[10px] text-white/60">{figure.code}/500</span>
            </div>
            <div className="mt-2.5 flex items-center justify-between border-t border-white/15 pt-2 text-[9.5px] text-white/65">
              <span>{meta.foilDesc}</span>
              <span className="h-[2.5px] w-7 rounded-full" style={{ background: c3 }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
