import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Waves, X, ArrowRight } from 'lucide-react'
import { WALLPAPER_PRESETS } from '../lib/constants'
import { useApp } from '../lib/ctx'
import { useWallpaper } from '../lib/store'

export function CogrelLogo({ compact = false }: { compact?: boolean }) {
  const { t } = useApp()
  return (
    <a href="#/" className="group flex items-center gap-3" aria-label="Cogrel 首页">
      {/* Artistic Oceanic Tide & Compass Emblem */}
      <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-[14px] bg-gradient-to-br from-[#22d3ee] via-[#0284c7] to-[#1e3a8a] shadow-[0_10px_24px_-8px_rgba(2,132,199,0.72),inset_0_1.5px_1px_rgba(255,255,255,0.75)] transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover:scale-[1.04]">
        <svg viewBox="0 0 40 40" className="size-8" aria-hidden>
          {/* Subtle compass halo */}
          <circle cx="20" cy="20" r="15.5" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.1" strokeDasharray="2 3" />
          {/* Sculptural Crescent 'C' */}
          <path d="M28.2 12.6A11.2 11.2 0 1 0 28.2 27.4" fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
          {/* Interlocking East-West Ocean Wave */}
          <path d="M12.5 22.2c3.2-3.6 7.4-3.6 10.6 0 2.8 3.1 6.4 3.1 9.2 0" fill="none" stroke="#cffafe" strokeWidth="2.5" strokeLinecap="round" />
          {/* North-East Compass Star Glint */}
          <path d="M28.5 9.2l1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2Z" fill="#ffffff" />
        </svg>
      </span>
      {!compact && (
        <span className="flex min-w-0 flex-col leading-none">
          <span className="font-display text-[24px] font-bold tracking-[0.02em] text-ink">
            {t.brand}
          </span>
          <span className="mt-0.5 truncate text-[10.5px] font-medium tracking-[0.04em] text-mute">
            {t.subtitle}
          </span>
        </span>
      )}
    </a>
  )
}

export function Background() {
  const [wp] = useWallpaper()
  const preset = WALLPAPER_PRESETS.find((p) => p.id === wp.preset) ?? WALLPAPER_PRESETS[0]
  const photoUrl = wp.preset === 'custom' && wp.customUrl ? wp.customUrl : preset.image

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {photoUrl ? (
        <>
          <div
            className="absolute inset-0 scale-[1.02] bg-cover bg-center transition-all duration-700"
            style={{ backgroundImage: `url(${photoUrl})` }}
          />
          {/* Adjustable frosted ocean veil — respects 0% for crystal-clear custom wallpapers */}
          <div
            className="absolute inset-0 transition-opacity duration-300"
            style={{
              background: 'linear-gradient(180deg, rgba(235,246,253,0.68) 0%, rgba(232,244,252,0.56) 50%, rgba(226,241,252,0.70) 100%)',
              opacity: Math.max(0, Math.min(0.85, wp.veil / 100)),
              backdropFilter: wp.veil > 8 ? 'blur(2px)' : 'none',
            }}
          />
        </>
      ) : (
        <>
          <div className="absolute inset-0 transition-all duration-700" style={{ background: preset.bg }} />
          {/* Luminous Oceanic Caustic Orbs */}
          <div className="absolute -left-36 top-16 h-[540px] w-[540px] rounded-full bg-[#38bdf8]/28 blur-[120px] [animation:drift_24s_ease-in-out_infinite]" />
          <div className="absolute -right-28 top-[-40px] h-[580px] w-[580px] rounded-full bg-[#2dd4bf]/24 blur-[130px] [animation:drift_28s_ease-in-out_infinite_reverse]" />
          <div className="absolute bottom-[-180px] left-1/3 h-[520px] w-[680px] rounded-full bg-[#60a5fa]/26 blur-[130px] [animation:caustic_26s_ease-in-out_infinite]" />
          {/* Subtle Oceanic Tide Wave Lines */}
          <svg className="absolute inset-x-0 bottom-0 h-[260px] w-full opacity-[0.16]" viewBox="0 0 1440 260" preserveAspectRatio="none">
            <path d="M0,160 C260,90 520,230 820,150 C1080,80 1280,170 1440,120 L1440,260 L0,260 Z" fill="url(#ocean-wave-grad)" />
            <defs>
              <linearGradient id="ocean-wave-grad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="50%" stopColor="#0ea5e9" />
                <stop offset="100%" stopColor="#2dd4bf" />
              </linearGradient>
            </defs>
          </svg>
        </>
      )}
    </div>
  )
}

export function AnnouncementBar() {
  const { openPublish, t } = useApp()
  const [open, setOpen] = useState(() => sessionStorage.getItem('cogrel:ann') !== '0')
  const [i, setI] = useState(0)
  useEffect(() => {
    if (!open) return
    const timer = setInterval(() => setI((v) => (v + 1) % t.announcements.length), 5500)
    return () => clearInterval(timer)
  }, [open, t.announcements.length])
  if (!open) return null
  return (
    <div className="relative z-30 flex h-10 items-center justify-center gap-3 bg-[#092038]/90 px-10 text-[12.5px] text-sky-50 backdrop-blur-md">
      <span className="hidden items-center gap-1.5 rounded-full bg-sky-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200 ring-1 ring-sky-300/25 sm:inline-flex">
        <Waves className="size-3" aria-hidden /> {t.announcementTag}
      </span>
      <div className="relative h-5 min-w-0 flex-1 overflow-hidden sm:max-w-[660px] sm:flex-none">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.p
            key={`${i}-${t.brand}`}
            initial={{ y: 14, opacity: 0, filter: 'blur(3px)' }}
            animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
            exit={{ y: -14, opacity: 0, filter: 'blur(3px)' }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="truncate text-center leading-5"
          >
            {t.announcements[i % t.announcements.length]}
          </motion.p>
        </AnimatePresence>
      </div>
      <button
        onClick={() => openPublish()}
        className="press hidden shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1 text-[11.5px] font-semibold text-[#0b1f33] hover:bg-sky-50 sm:inline-flex"
      >
        {t.publishNow} <ArrowRight className="size-3" aria-hidden />
      </button>
      <button
        aria-label="Close"
        onClick={() => { sessionStorage.setItem('cogrel:ann', '0'); setOpen(false) }}
        className="press absolute right-2 grid size-7 place-items-center rounded-full text-sky-200/70 hover:bg-white/10 hover:text-white"
      >
        <X className="size-4" />
      </button>
    </div>
  )
}
