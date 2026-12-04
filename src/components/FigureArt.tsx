import { useState } from 'react'
import { RARITY_META, type Figure } from '../data/figures'

/**
 * Redesigned 3D Cogrel Sea-Crystal Liquid Glass Blind-Box.
 * Supports continuous 1:1 ribbon seal tearing (tear: 0..1) and lid pop-open (pull: 0..1).
 */
export function CrystalBlindBox({
  packName,
  packBadge,
  gradient,
  accent,
  tear,
  pull,
}: {
  packName: string
  packBadge: string
  gradient: string
  accent: string
  tear: number
  pull: number
}) {
  const [tilt, setTilt] = useState({ rx: -14, ry: -24 })
  const lidLift = Math.round(pull * 46)
  const glowIntensity = Math.min(1, tear * 0.65 + pull * 0.85)

  // Exact airtight 3D prism dimensions (zero gaps on every seam & rotation angle)
  const W = 190
  const D = 140
  const H_LID = 58
  const H_BODY = 142
  const HALF_W = W / 2 // 95
  const HALF_D = D / 2 // 70
  const SIDE_LEFT = (W - D) / 2 // 25 -> centers a D-wide side panel at x = HALF_W
  const LID_TOP_Y = (H_LID - D) / 2 // -41 -> centers a D-tall cap at y = H_LID / 2
  const BODY_CAP_Y = (H_BODY - D) / 2 // 1 -> centers a D-tall cap at y = H_BODY / 2

  return (
    <div
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        const nx = (e.clientX - r.left) / r.width - 0.5
        const ny = (e.clientY - r.top) / r.height - 0.5
        setTilt({ rx: -14 - ny * 14, ry: -24 + nx * 26 })
      }}
      onPointerLeave={() => setTilt({ rx: -14, ry: -24 })}
      className="relative flex h-[300px] w-[300px] items-center justify-center select-none sm:h-[330px] sm:w-[330px]"
      style={{ perspective: '1050px' }}
    >
      {/* Ambient oceanic prism halo behind box */}
      <div
        className="pointer-events-none absolute inset-6 rounded-full blur-3xl transition-opacity duration-300"
        style={{
          background: `radial-gradient(circle, ${accent}66 0%, rgba(56,189,248,0.22) 55%, transparent 75%)`,
          opacity: 0.45 + glowIntensity * 0.55,
        }}
      />

      {/* Soft ground shadow beneath box */}
      <div
        className="pointer-events-none absolute bottom-5 h-7 w-48 rounded-full blur-xl"
        style={{ background: 'rgba(11, 31, 51, 0.24)' }}
      />

      {/* 3D Airtight Isometric Sea-Crystal Box */}
      <div
        className="preserve-3d relative transition-transform duration-200 ease-out"
        style={{
          width: W,
          height: H_LID + H_BODY,
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {/* Inner glowing crystal energy core visible when lid lifts */}
        <div
          className="pointer-events-none absolute inset-x-4 top-8 h-16 rounded-full blur-xl transition-all duration-150"
          style={{
            background: `radial-gradient(circle, #ffffff 0%, ${accent} 60%, transparent 100%)`,
            opacity: glowIntensity,
            transform: `translateZ(0px) scale(${0.8 + pull * 0.75})`,
          }}
        />

        {/* LOWER BOX BODY (All 6 faces mathematically joined at 0.0px tolerance) */}
        <div
          className="preserve-3d absolute left-0"
          style={{ top: H_LID, width: W, height: H_BODY }}
        >
          {/* Back face */}
          <div
            className="absolute inset-0 rounded-[4px]"
            style={{
              transform: `rotateY(180deg) translateZ(${HALF_D}px)`,
              background: gradient,
              filter: 'brightness(0.76)',
              border: '1px solid rgba(255,255,255,0.45)',
            }}
          />

          {/* Bottom face */}
          <div
            className="absolute left-0 rounded-[4px]"
            style={{
              top: BODY_CAP_Y,
              width: W,
              height: D,
              transform: `rotateX(-90deg) translateZ(${H_BODY / 2}px)`,
              background: gradient,
              filter: 'brightness(0.68)',
              border: '1px solid rgba(255,255,255,0.4)',
            }}
          />

          {/* Inner top rim deck (visible when lid pulls upward) */}
          <div
            className="absolute left-0 flex items-center justify-center rounded-[4px]"
            style={{
              top: BODY_CAP_Y,
              width: W,
              height: D,
              transform: `rotateX(90deg) translateZ(${H_BODY / 2}px)`,
              background: `radial-gradient(circle, rgba(255,255,255,0.95) 0%, ${accent}aa 55%, rgba(11,31,51,0.55) 100%)`,
              border: '1.5px solid rgba(255,255,255,0.75)',
            }}
          >
            <div className="h-2.5 w-24 rounded-full bg-white/80 blur-[1px]" />
          </div>

          {/* Left side face */}
          <div
            className="absolute top-0 rounded-[4px]"
            style={{
              left: SIDE_LEFT,
              width: D,
              height: H_BODY,
              transform: `rotateY(-90deg) translateZ(${HALF_W}px)`,
              background: gradient,
              filter: 'brightness(0.92)',
              border: '1px solid rgba(255,255,255,0.65)',
              boxShadow: 'inset 0 0 24px rgba(255,255,255,0.18)',
            }}
          />

          {/* Right side face (airtightly joined at x = W) */}
          <div
            className="absolute top-0 flex flex-col items-center justify-between overflow-hidden rounded-[4px] p-3"
            style={{
              left: SIDE_LEFT,
              width: D,
              height: H_BODY,
              transform: `rotateY(90deg) translateZ(${HALF_W}px)`,
              background: gradient,
              filter: 'brightness(0.84)',
              border: '1px solid rgba(255,255,255,0.65)',
              boxShadow: 'inset 1px 0 0 rgba(255,255,255,0.7), inset 0 -18px 28px rgba(11,31,51,0.18)',
            }}
          >
            <span className="text-[8.5px] font-bold tracking-[0.22em] text-white/75 uppercase">COGREL EDITION</span>
            <div className="grid size-10 place-items-center rounded-xl border border-white/45 bg-white/18">
              <span className="font-display text-[17px] font-bold text-white/95">C</span>
            </div>
            <span className="font-mono text-[8.5px] tracking-widest text-white/70">500 FIGURES</span>
          </div>

          {/* Front acrylic crystal face */}
          <div
            className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[4px] p-4"
            style={{
              transform: `translateZ(${HALF_D}px)`,
              background: gradient,
              border: '1.5px solid rgba(255,255,255,0.85)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -12px 24px rgba(11,31,51,0.14)',
            }}
          >
            {/* Diagonal prism shine */}
            <div className="pointer-events-none absolute -left-8 -top-8 h-36 w-24 rotate-[28deg] bg-white/25 blur-md" />
            <div className="relative flex items-center justify-between text-[10px] font-semibold tracking-widest text-white/90 uppercase">
              <span>COGREL · 500</span>
              <span className="rounded-full bg-white/25 px-2 py-0.5 text-[9.5px]">{packBadge}</span>
            </div>
            <div className="relative text-center">
              <p className="font-display text-[22px] font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.22)]">
                Cogrel
              </p>
              <p className="text-[11px] font-medium tracking-wider text-white/90">{packName}</p>
            </div>
            <div className="relative flex items-center justify-between text-[9.5px] text-white/85">
              <span>1 FIGURE · 1 CARD</span>
              <span>LIQUID GLASS</span>
            </div>
          </div>

          {/* Glowing Light Seam at top edge of lower body */}
          <div
            className="pointer-events-none absolute -top-1.5 left-0 right-0 h-3 rounded-full blur-md transition-opacity"
            style={{
              transform: `translateZ(${HALF_D + 1}px)`,
              background: 'linear-gradient(90deg, #bae6fd, #ffffff, #67e8f9)',
              opacity: 0.2 + glowIntensity * 0.8,
            }}
          />
        </div>

        {/* UPPER CRYSTAL LID (All 5 outer faces mathematically joined, lifts smoothly on Stage 2 pull) */}
        <div
          className="preserve-3d absolute left-0 top-0 transition-transform duration-75"
          style={{
            width: W,
            height: H_LID,
            transform: `translateY(${-lidLift}px) rotateX(${pull * 7}deg)`,
          }}
        >
          {/* Lid back face */}
          <div
            className="absolute inset-0 rounded-[4px]"
            style={{
              transform: `rotateY(180deg) translateZ(${HALF_D}px)`,
              background: gradient,
              filter: 'brightness(0.78)',
              border: '1px solid rgba(255,255,255,0.5)',
            }}
          />

          {/* Lid left face */}
          <div
            className="absolute top-0 rounded-[4px]"
            style={{
              left: SIDE_LEFT,
              width: D,
              height: H_LID,
              transform: `rotateY(-90deg) translateZ(${HALF_W}px)`,
              background: gradient,
              filter: 'brightness(0.92)',
              border: '1px solid rgba(255,255,255,0.68)',
            }}
          />

          {/* Lid right face (airtightly joined at x = W) */}
          <div
            className="absolute top-0 rounded-[4px]"
            style={{
              left: SIDE_LEFT,
              width: D,
              height: H_LID,
              transform: `rotateY(90deg) translateZ(${HALF_W}px)`,
              background: gradient,
              filter: 'brightness(0.86)',
              border: '1px solid rgba(255,255,255,0.68)',
              boxShadow: 'inset 1px 0 0 rgba(255,255,255,0.75)',
            }}
          />

          {/* Lid top crystal cap */}
          <div
            className="absolute left-0 flex items-center justify-center rounded-[4px]"
            style={{
              top: LID_TOP_Y,
              width: W,
              height: D,
              transform: `rotateX(90deg) translateZ(${H_LID / 2}px)`,
              background: 'linear-gradient(135deg, rgba(255,255,255,0.82), rgba(186,230,253,0.62), rgba(125,211,252,0.48))',
              border: '1.5px solid rgba(255,255,255,0.92)',
              boxShadow: 'inset 0 0 24px rgba(255,255,255,0.55)',
            }}
          >
            <div className="grid size-11 place-items-center rounded-2xl bg-white/55 ring-1 ring-white/90 shadow-sm">
              <span className="font-display text-[20px] font-bold text-[#0369a1]">C</span>
            </div>
          </div>

          {/* Lid front face */}
          <div
            className="absolute inset-0 flex items-center justify-center rounded-[4px]"
            style={{
              transform: `translateZ(${HALF_D}px)`,
              background: gradient,
              border: '1.5px solid rgba(255,255,255,0.88)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.95)',
            }}
          >
            <span className="text-[10px] font-bold tracking-[0.26em] text-white/92 uppercase">FIGURE · BOX</span>
          </div>
        </div>

        {/* HOLOGRAPHIC TEAR-STRIP RIBBON SEAL (wraps front & right seam, peels 1:1 with slider) */}
        {tear < 0.99 && (
          <>
            {/* Front ribbon seal */}
            <div
              className="pointer-events-none absolute left-0 right-0 h-[10px] overflow-visible"
              style={{ top: H_LID - 5, transform: `translateZ(${HALF_D + 1.5}px)` }}
            >
              {/* Unpeeled remainder */}
              <div
                className="absolute bottom-0 right-0 top-0"
                style={{
                  left: `${tear * 100}%`,
                  background: 'linear-gradient(90deg, #ffffff, #bae6fd, #f0abfc, #ffffff)',
                  boxShadow: '0 0 10px rgba(255,255,255,0.9)',
                }}
              />
              {/* Peeling curled ribbon tab */}
              {tear > 0.02 && (
                <div
                  className="absolute top-0 h-[10px] origin-right rounded-l-full"
                  style={{
                    left: `${Math.max(-22, tear * 100 - 25)}%`,
                    width: `${Math.min(54, tear * 58 + 18)}px`,
                    background: 'linear-gradient(90deg, #e0f2fe, #ffffff)',
                    transform: `rotate(${-24 - tear * 38}deg) translateY(${tear * 16}px)`,
                    boxShadow: '0 6px 14px rgba(14,165,233,0.4)',
                  }}
                />
              )}
            </div>

            {/* Right-side continuation of ribbon seal (so wrap looks seamless around the corner) */}
            <div
              className="pointer-events-none absolute h-[10px]"
              style={{
                top: H_LID - 5,
                left: SIDE_LEFT,
                width: D,
                transform: `rotateY(90deg) translateZ(${HALF_W + 1.5}px)`,
                background: 'linear-gradient(90deg, #ffffff, #bae6fd, #e0f2fe)',
                opacity: Math.max(0, 1 - tear * 1.15),
                boxShadow: '0 0 8px rgba(255,255,255,0.75)',
              }}
            />
          </>
        )}
      </div>
    </div>
  )
}

/**
 * Original non-infringing stylized Chibi Art-Toy SVG (unique per figure).
 */
export function ChibiToySvg({ figure, size = 160 }: { figure: Figure; size?: number }) {
  const [c1, c2, c3] = figure.palette
  const uid = `fig-${figure.id}`
  const isSSR = figure.rarity === 'SSR'
  const isSR = figure.rarity === 'SR'

  return (
    <svg viewBox="0 0 180 200" width={size} height={Math.round(size * 1.11)} className="drop-shadow-[0_14px_22px_rgba(11,31,51,0.28)]" aria-hidden>
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={c2} />
          <stop offset="55%" stopColor={c1} />
          <stop offset="100%" stopColor={c1} />
        </linearGradient>
        <radialGradient id={`${uid}-aura`} cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor={c3} stopOpacity={isSSR ? '0.62' : isSR ? '0.42' : '0.24'} />
          <stop offset="100%" stopColor={c3} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-skin`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff7ed" />
          <stop offset="100%" stopColor="#fde6d2" />
        </linearGradient>
      </defs>

      {/* Luminous Halo behind high-rarity figures */}
      <circle cx="90" cy="94" r="76" fill={`url(#${uid}-aura)`} />
      {(isSSR || isSR) && (
        <circle cx="90" cy="84" r="58" fill="none" stroke={c3} strokeWidth={isSSR ? '2.2' : '1.4'} strokeDasharray={isSSR ? '6 4' : '3 6'} opacity="0.75" />
      )}

      {/* Cute Toy Shadow */}
      <ellipse cx="90" cy="184" rx="44" ry="9" fill="rgba(11,31,51,0.18)" />

      {/* Legs / Sneakers */}
      <rect x="65" y="156" width="18" height="24" rx="9" fill={c1} stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" />
      <rect x="97" y="156" width="18" height="24" rx="9" fill={c1} stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" />
      <ellipse cx="74" cy="179" rx="12" ry="5" fill="#ffffff" stroke={c1} strokeWidth="1.5" />
      <ellipse cx="106" cy="179" rx="12" ry="5" fill="#ffffff" stroke={c1} strokeWidth="1.5" />

      {/* Outfit / Torso (Vinyl Toy Chibi Proportion) */}
      <path
        d="M56 122 C56 106 70 100 90 100 C110 100 124 106 124 122 L128 158 C128 164 122 168 115 168 L65 168 C58 168 52 164 52 158 Z"
        fill={`url(#${uid}-body)`}
        stroke="rgba(255,255,255,0.85)"
        strokeWidth="2.2"
      />
      {/* Outfit accent stripe / sash */}
      <path d="M72 103 L90 124 L108 103" fill="none" stroke={c3} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="90" cy="136" r="10" fill="rgba(255,255,255,0.22)" stroke="rgba(255,255,255,0.65)" strokeWidth="1.4" />
      <text x="90" y="140" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="800" fontFamily="sans-serif">
        {figure.code.slice(1)}
      </text>

      {/* Arms */}
      <ellipse cx="47" cy="132" rx="10" ry="16" transform="rotate(18 47 132)" fill={`url(#${uid}-body)`} stroke="rgba(255,255,255,0.75)" strokeWidth="1.8" />
      <ellipse cx="133" cy="130" rx="10" ry="16" transform="rotate(-24 133 130)" fill={`url(#${uid}-body)`} stroke="rgba(255,255,255,0.75)" strokeWidth="1.8" />

      {/* Iconic Category Prop in Right Hand */}
      <g transform="translate(132, 114)">
        {figure.prop === 'mic' && (
          <>
            <line x1="2" y1="24" x2="14" y2="2" stroke="#1e293b" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="16" cy="-2" r="8" fill={c3} stroke="#fff" strokeWidth="1.8" />
          </>
        )}
        {figure.prop === 'football' && (
          <>
            <circle cx="12" cy="14" r="13" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
            <polygon points="12,7 17,11 15,17 9,17 7,11" fill="#0f172a" />
          </>
        )}
        {figure.prop === 'basketball' && (
          <>
            <circle cx="12" cy="14" r="13" fill="#f97316" stroke="#7c2d12" strokeWidth="2" />
            <path d="M1 14h22M12 1v26M5 5c5 6 5 12 0 18M19 5c-5 6-5 12 0 18" fill="none" stroke="#7c2d12" strokeWidth="1.3" />
          </>
        )}
        {figure.prop === 'scroll' && (
          <>
            <rect x="2" y="0" width="16" height="26" rx="4" fill="#fef3c7" stroke={c1} strokeWidth="2" />
            <rect x="0" y="-2" width="20" height="5" rx="2.5" fill={c3} />
            <rect x="0" y="23" width="20" height="5" rx="2.5" fill={c3} />
          </>
        )}
        {figure.prop === 'atom' && (
          <>
            <ellipse cx="12" cy="10" rx="14" ry="5.5" fill="none" stroke={c2} strokeWidth="2" transform="rotate(35 12 10)" />
            <ellipse cx="12" cy="10" rx="14" ry="5.5" fill="none" stroke={c3} strokeWidth="2" transform="rotate(-35 12 10)" />
            <circle cx="12" cy="10" r="4" fill="#ffffff" stroke={c1} strokeWidth="1.5" />
          </>
        )}
        {figure.prop === 'clapper' && (
          <>
            <rect x="0" y="4" width="24" height="18" rx="3" fill="#0f172a" stroke="#fff" strokeWidth="1.6" />
            <rect x="0" y="0" width="24" height="6" rx="2" fill={c3} transform="rotate(-12 0 4)" />
          </>
        )}
        {figure.prop === 'guitar' && (
          <>
            <line x1="16" y1="-12" x2="8" y2="12" stroke="#fde68a" strokeWidth="4" strokeLinecap="round" />
            <ellipse cx="6" cy="18" rx="11" ry="12" fill={c3} stroke="#fff" strokeWidth="1.8" />
            <circle cx="6" cy="18" r="3.5" fill="#0f172a" />
          </>
        )}
        {figure.prop === 'brush' && (
          <>
            <line x1="2" y1="24" x2="18" y2="-4" stroke="#92400e" strokeWidth="4" strokeLinecap="round" />
            <path d="M18 -4c4-6 8-6 7 0-1 4-4 6-7 0Z" fill={c3} stroke="#fff" strokeWidth="1.4" />
          </>
        )}
        {(figure.prop === 'crown' || figure.prop === 'trophy') && (
          <>
            <path d="M2 2h20l-3 12c-1 4-4 6-7 6s-6-2-7-6L2 2Z" fill="#facc15" stroke="#fff" strokeWidth="1.6" />
            <rect x="9" y="20" width="6" height="6" fill="#eab308" />
            <rect x="5" y="25" width="14" height="4" rx="2" fill="#ca8a04" />
          </>
        )}
      </g>

      {/* Stylized Blind-Box Head (Abstract Art-Toy, Zero Real Face!) */}
      <rect x="46" y="34" width="88" height="74" rx="36" fill={`url(#${uid}-skin)`} stroke="rgba(255,255,255,0.92)" strokeWidth="2.4" />
      {/* Glossy Vinyl Reflection */}
      <ellipse cx="68" cy="48" rx="14" ry="6" fill="rgba(255,255,255,0.65)" transform="rotate(-18 68 48)" />
      {/* Hair Cap */}
      <path d="M46 66 C46 38 66 28 90 28 C114 28 134 38 134 66 C120 54 106 50 90 50 C74 50 60 54 46 66 Z" fill={c1} />

      {/* Cute Minimal Art-Toy Eyes & Cheeks */}
      <circle cx="72" cy="74" r="4.8" fill="#0f172a" />
      <circle cx="108" cy="74" r="4.8" fill="#0f172a" />
      <circle cx="73.8" cy="72.2" r="1.8" fill="#ffffff" />
      <circle cx="109.8" cy="72.2" r="1.8" fill="#ffffff" />
      <ellipse cx="60" cy="82" rx="5.5" ry="3" fill="#fda4af" opacity="0.72" />
      <ellipse cx="120" cy="82" rx="5.5" ry="3" fill="#fda4af" opacity="0.72" />
      <path d="M84 84 Q90 89 96 84" fill="none" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />

      {/* Headgear Variants */}
      {figure.headgear === 'crown' && (
        <path d="M62 34 L68 14 L82 25 L90 10 L98 25 L112 14 L118 34 Z" fill="#facc15" stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
      )}
      {figure.headgear === 'cap' && (
        <>
          <path d="M48 48 C50 24 130 24 132 48 Z" fill={c3} stroke="#fff" strokeWidth="1.8" />
          <path d="M90 46 L142 50 C140 56 122 57 90 52 Z" fill={c1} stroke="#fff" strokeWidth="1.4" />
        </>
      )}
      {figure.headgear === 'headphones' && (
        <>
          <path d="M44 72 C44 20 136 20 136 72" fill="none" stroke={c3} strokeWidth="5.5" strokeLinecap="round" />
          <rect x="36" y="60" width="12" height="24" rx="6" fill={c1} stroke="#fff" strokeWidth="1.6" />
          <rect x="132" y="60" width="12" height="24" rx="6" fill={c1} stroke="#fff" strokeWidth="1.6" />
        </>
      )}
      {figure.headgear === 'headband' && (
        <rect x="46" y="48" width="88" height="10" rx="5" fill={c3} stroke="#fff" strokeWidth="1.5" />
      )}
      {figure.headgear === 'beret' && (
        <path d="M44 46 C48 22 124 18 136 42 C112 48 68 50 44 46 Z" fill={c3} stroke="#fff" strokeWidth="1.8" />
      )}
      {figure.headgear === 'hat' && (
        <>
          <ellipse cx="90" cy="38" rx="52" ry="8" fill={c1} stroke="#fff" strokeWidth="1.6" />
          <rect x="64" y="14" width="52" height="24" rx="8" fill={c1} stroke="#fff" strokeWidth="1.6" />
          <rect x="64" y="29" width="52" height="6" fill={c3} />
        </>
      )}
      {figure.headgear === 'laurel' && (
        <path d="M52 44 C64 26 116 26 128 44" fill="none" stroke="#facc15" strokeWidth="4.5" strokeDasharray="7 4" strokeLinecap="round" />
      )}
      {figure.headgear === 'glasses' && (
        <g stroke={c3} strokeWidth="2.4" fill="rgba(255,255,255,0.28)">
          <circle cx="72" cy="74" r="11" />
          <circle cx="108" cy="74" r="11" />
          <line x1="83" y1="74" x2="97" y2="74" />
        </g>
      )}
    </svg>
  )
}

/**
 * Interactive 3D Holographic Trading Card (inspired by simeydotme/pokemon-cards-css).
 * flip: 0 = card back, 1 = card front (continuous 1:1 rotation!).
 */
export function HoloFigureCard({ figure, flip }: { figure: Figure; flip: number }) {
  const [pointer, setPointer] = useState({ mx: 50, my: 50, rx: 0, ry: 0 })
  const meta = RARITY_META[figure.rarity]

  return (
    <div
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        const px = ((e.clientX - r.left) / r.width) * 100
        const py = ((e.clientY - r.top) / r.height) * 100
        setPointer({ mx: px, my: py, rx: -(py - 50) * 0.28, ry: (px - 50) * 0.32 })
      }}
      onPointerLeave={() => setPointer({ mx: 50, my: 50, rx: 0, ry: 0 })}
      className="relative h-[360px] w-[252px] select-none sm:h-[390px] sm:w-[274px]"
      style={{ perspective: '1100px' }}
    >
      <div
        className="preserve-3d relative h-full w-full transition-transform duration-150 ease-out"
        style={{
          transform: `rotateY(${flip * 180 + pointer.ry}deg) rotateX(${pointer.rx}deg)`,
          ['--mx' as string]: `${pointer.mx}%`,
          ['--my' as string]: `${pointer.my}%`,
        }}
      >
        {/* CARD BACK */}
        <div
          className="backface-hidden absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-[24px] p-5"
          style={{
            background: 'linear-gradient(145deg, rgba(14,165,233,0.78), rgba(30,58,138,0.86))',
            backdropFilter: 'blur(20px)',
            border: '2px solid rgba(255,255,255,0.8)',
            boxShadow: '0 26px 56px -18px rgba(11,31,51,0.5), inset 0 1px 0 rgba(255,255,255,0.9)',
          }}
        >
          <div className="absolute inset-3 rounded-[18px] border border-white/30" />
          <div className="grid size-24 place-items-center rounded-full border border-white/40 bg-white/15 backdrop-blur-md">
            <span className="font-display text-[44px] font-bold text-white">C</span>
          </div>
          <p className="font-display mt-4 text-[24px] font-bold tracking-wider text-white">Cogrel</p>
          <p className="mt-1 text-[11px] tracking-[0.22em] text-sky-100/85 uppercase">500 EDITION · COLLECTIBLE</p>
        </div>

        {/* CARD FRONT (Holographic Prism Foil) */}
        <div
          className="backface-hidden absolute inset-0 flex flex-col overflow-hidden rounded-[24px] p-3.5"
          style={{
            transform: 'rotateY(180deg)',
            background: 'linear-gradient(160deg, rgba(255,255,255,0.94), rgba(236,248,255,0.88))',
            border: '2px solid rgba(255,255,255,0.95)',
            boxShadow: `0 28px 60px -16px ${meta.glow}, inset 0 1px 0 rgba(255,255,255,1)`,
          }}
        >
          {/* Foil Shimmer Layers */}
          <div className="holo-card-prism pointer-events-none absolute inset-0 opacity-65" />
          <div className="holo-card-glare pointer-events-none absolute inset-0 opacity-80" />

          {/* Header Row */}
          <div className="relative flex items-center justify-between text-[11px] font-bold">
            <span className="rounded-full px-2.5 py-0.5 text-white shadow-sm" style={{ background: meta.bg }}>
              {meta.label}
            </span>
            <span className="font-mono text-[#284663]">{figure.code} / 500</span>
          </div>

          {/* Art Frame */}
          <div
            className="relative mt-2.5 flex flex-1 items-center justify-center overflow-hidden rounded-[18px] ring-1 ring-white/80"
            style={{
              background: `radial-gradient(circle at 50% 35%, ${figure.palette[1]}66, ${figure.palette[0]}28 70%, rgba(255,255,255,0.5))`,
            }}
          >
            <ChibiToySvg figure={figure} size={162} />
            <span className="absolute bottom-2 right-2 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-[#0b1f33] backdrop-blur">
              {figure.categoryLabel}
            </span>
          </div>

          {/* Footer Name & Quote */}
          <div className="relative mt-3 text-[#0b1f33]">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="truncate font-display text-[20px] font-bold">{figure.name}</h3>
              <span className="shrink-0 text-[11.5px] font-semibold text-east">{figure.alias}</span>
            </div>
            <p className="mt-1 truncate text-[11px] text-[#5a7794]">{figure.quote}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Interactive 3D Pedestal Figurine Showcase (Stage 4 — matches video 00:12-00:19).
 */
export function FigureDiorama3D({ figure, zoom }: { figure: Figure; zoom: number }) {
  const [rot, setRot] = useState({ y: 0, x: -6 })
  const [dragging, setDragging] = useState(false)
  const meta = RARITY_META[figure.rarity]

  return (
    <div
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        setDragging(true)
      }}
      onPointerMove={(e) => {
        if (!dragging) return
        setRot((r) => ({ y: r.y + e.movementX * 0.7, x: Math.max(-20, Math.min(18, r.x - e.movementY * 0.4)) }))
      }}
      onPointerUp={(e) => {
        try { e.currentTarget.releasePointerCapture(e.pointerId) } catch {}
        setDragging(false)
      }}
      className="relative flex h-[370px] w-[320px] cursor-grab items-center justify-center select-none active:cursor-grabbing sm:w-[400px]"
      style={{ perspective: '1000px', touchAction: 'none' }}
    >
      <div
        className="preserve-3d relative flex flex-col items-center transition-transform duration-150 ease-out"
        style={{ transform: `scale(${zoom}) rotateX(${rot.x}deg) rotateY(${rot.y}deg)` }}
      >
        {/* Glowing Rarity Aura */}
        <div
          className="pointer-events-none absolute -inset-6 rounded-full blur-3xl"
          style={{ background: `radial-gradient(circle, ${meta.glow} 0%, transparent 70%)` }}
        />

        {/* Floating Stylized Figurine */}
        <div style={{ animation: 'pet-bob 3.6s ease-in-out infinite' }} className="relative z-10">
          <ChibiToySvg figure={figure} size={206} />
        </div>

        {/* Sculptural Liquid Glass Oceanic Pedestal */}
        <div
          className="relative -mt-6 flex h-[54px] w-[240px] flex-col items-center justify-center rounded-[50%] border border-white/85"
          style={{
            background: 'linear-gradient(180deg, rgba(255,255,255,0.72) 0%, rgba(186,230,253,0.42) 100%)',
            backdropFilter: 'blur(16px)',
            boxShadow: `0 18px 40px -10px ${meta.glow}, inset 0 2px 6px rgba(255,255,255,0.95)`,
          }}
        >
          <span className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#0b1f33]/85">
            {figure.code} · {figure.rarity}
          </span>
        </div>
      </div>
    </div>
  )
}
