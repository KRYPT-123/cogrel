import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Gift, Sparkles, RotateCcw, Share2, Layers, BookOpen, Minus, Plus, Clock, PenSquare, Search, X, Lock, Check, ChevronRight, ArrowDown,
} from 'lucide-react'
import { toast } from 'sonner'
import { api, type GachaState } from '../lib/api'
import { ALL_FIGURES, FIGURE_BY_ID, FIGURE_CATEGORIES, PACK_THEMES, RARITY_META, type Figure, type FigureCategory, type Rarity } from '../data/figures'
import { useApp } from '../lib/ctx'
import { ModalShell } from './ModalShell'
import { ChibiToySvg, CrystalBlindBox, FigureDiorama3D, HoloFigureCard } from './FigureArt'

type Stage = 'seal' | 'pull' | 'flip' | 'showcase'

export function BlindBoxPage() {
  const { openPublish, refreshKey, bumpRefresh } = useApp()
  const [state, setState] = useState<GachaState | null>(null)
  const [loading, setLoading] = useState(true)

  const [packId, setPackId] = useState(PACK_THEMES[0].id)
  const [stage, setStage] = useState<Stage>('seal')
  const [tear, setTear] = useState(0) // 0..1
  const [pull, setPull] = useState(0) // 0..1
  const [flip, setFlip] = useState(0) // 0..1
  const [viewMode, setViewMode] = useState<'figurine' | 'card'>('figurine')
  const [zoom, setZoom] = useState(1)

  const [pulled, setPulled] = useState<{ figure: Figure; isNew: boolean; count: number } | null>(null)
  const [drawing, setDrawing] = useState(false)

  // Collection Dex Modal
  const [dexOpen, setDexOpen] = useState(false)
  const [dexCat, setDexCat] = useState<FigureCategory | 'all'>('all')
  const [dexRarity, setDexRarity] = useState<Rarity | 'all'>('all')
  const [dexOwnedOnly, setDexOwnedOnly] = useState(false)
  const [dexQuery, setDexQuery] = useState('')

  const loadState = useCallback(async () => {
    try {
      const s = await api.gacha.state()
      setState(s)
    } catch {} finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadState() }, [loadState, refreshKey])

  // Live 1-second local countdown mirror for the 3-minute browse bar
  const [localSec, setLocalSec] = useState(0)
  useEffect(() => {
    if (state) setLocalSec(state.browseSec)
  }, [state])
  useEffect(() => {
    if (!state?.enabled) return
    const id = setInterval(() => setLocalSec((s) => (s + 1 >= (state.browseTarget || 180) ? state.browseTarget : s + 1)), 1000)
    return () => clearInterval(id)
  }, [state?.enabled, state?.browseTarget])

  const pack = PACK_THEMES.find((p) => p.id === packId) ?? PACK_THEMES[0]

  const resetPack = (nextPackId?: string) => {
    if (nextPackId) setPackId(nextPackId)
    setStage('seal')
    setTear(0)
    setPull(0)
    setFlip(0)
    setZoom(1)
    setViewMode('figurine')
    setPulled(null)
  }

  const executeDraw = async () => {
    if (drawing) return
    setDrawing(true)
    try {
      const res = await api.gacha.draw(packId)
      const fig = FIGURE_BY_ID.get(res.figureId) ?? ALL_FIGURES[0]
      setPulled({ figure: fig, isNew: res.isNew, count: res.count })
      setState(res.state)
      setStage('flip')
      setFlip(0)
      bumpRefresh()
    } catch (err) {
      toast.error((err as Error).message)
      setPull(0)
      setStage('seal')
      setTear(0)
    } finally {
      setDrawing(false)
    }
  }

  const completeFlip = () => {
    setFlip(1)
    setTimeout(() => {
      setStage('showcase')
      setViewMode('figurine')
    }, 650)
  }

  const sharePulled = async () => {
    if (!pulled) return
    const text = `我在 Cogrel 抽到了【${pulled.figure.rarity} · ${pulled.figure.name}（${pulled.figure.alias}）】编号 ${pulled.figure.code}/500！来 Cogrel 发文或浏览 3 分钟一起开盲盒：${location.origin}`
    try {
      await navigator.clipboard.writeText(text)
      toast.success('炫耀文案已复制，快发给朋友吧！')
    } catch {
      toast.error('复制失败')
    }
  }

  if (!loading && state && !state.enabled) {
    return (
      <section className="mx-auto flex min-h-[68dvh] max-w-[540px] items-center justify-center py-12">
        <div className="glass rounded-[28px] p-8 text-center">
          <Lock className="mx-auto size-10 text-east" />
          <h1 className="font-display mt-3 text-[24px] font-bold text-ink">潮玩盲盒功能已暂时关闭</h1>
          <p className="mt-2 text-[13.5px] text-mute">
            管理员当前关闭了盲盒抽卡功能。你之前收集的所有人物手办均已安全保存，待管理员重新开启后即可继续抽取与查看。
          </p>
        </div>
      </section>
    )
  }

  const ownedMap = new Map((state?.collection || []).map((c) => [c.figureId, c.count]))
  const fmtTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  const canDraw = Boolean(state && state.tickets > 0 && state.dailyDrawn < state.dailyLimit)

  const dexFiltered = ALL_FIGURES.filter((f) => {
    if (dexCat !== 'all' && f.category !== dexCat) return false
    if (dexRarity !== 'all' && f.rarity !== dexRarity) return false
    if (dexOwnedOnly && !ownedMap.has(f.id)) return false
    if (dexQuery.trim()) {
      const k = dexQuery.trim().toLowerCase()
      return f.name.toLowerCase().includes(k) || f.alias.toLowerCase().includes(k) || f.code.includes(k)
    }
    return true
  })

  return (
    <section className="mx-auto max-w-[1160px] space-y-5 pb-16 pt-2">
      {/* Top Status & Earning Strip (Liquid Glass) */}
      <div className="glass flex flex-wrap items-center justify-between gap-3 rounded-[24px] px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <span className="brand-gradient grid size-10 place-items-center rounded-2xl text-white shadow-md">
              <Gift className="size-5" />
            </span>
            <div>
              <h1 className="font-display text-[21px] font-bold leading-tight text-ink">Cogrel 潮玩盲盒 · 500 款古今中外人物</h1>
              <p className="text-[12px] text-mute">发表 1 篇文章 +1 抽 · 浏览满 3 分钟 +1 抽 · 每日上限 {state?.dailyLimit ?? 30} 张</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Ticket Wallet */}
          <div className="glass-soft flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12.5px]">
            <Sparkles className="size-3.5 text-amber-500" />
            <span className="text-mute">可用机会</span>
            <b className="text-[15px] font-bold tabular-nums text-ink">{state?.tickets ?? 0}</b>
            <span className="text-[11.5px] tabular-nums text-mute">· 今日 {state?.dailyDrawn ?? 0}/{state?.dailyLimit ?? 30}</span>
          </div>

          {/* Live 3-minute Browse Energy Pill */}
          <div className="glass-soft flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12px]" title="在 Cogrel 任意页面浏览满 3 分钟自动奖励 +1 抽">
            <Clock className="size-3.5 text-east" />
            <span className="tabular-nums font-semibold text-ink">{fmtTime(localSec)} / 03:00</span>
            <span className="h-1.5 w-12 overflow-hidden rounded-full bg-white/50">
              <span className="block h-full rounded-full bg-east transition-all" style={{ width: `${Math.min(100, (localSec / 180) * 100)}%` }} />
            </span>
          </div>

          <button type="button" onClick={() => setDexOpen(true)} className="press glass-soft inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold text-ink hover:bg-white/60">
            <BookOpen className="size-3.5 text-east" /> 图鉴 {state?.totalUnlocked ?? 0}/500
          </button>

          <button type="button" onClick={() => openPublish()} className="press brand-gradient inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold text-white shadow">
            <PenSquare className="size-3.5" /> 发文领 +1 抽
          </button>
        </div>
      </div>

      {/* Pack Series Selector (allow re-picking blind-box pack anytime on Stage 1 or Showcase) */}
      {(stage === 'seal' || stage === 'showcase') && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {PACK_THEMES.map((p) => {
            const active = packId === p.id
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => resetPack(p.id)}
                className={`press glass flex items-center justify-between rounded-2xl px-4 py-3 text-left transition-all ${
                  active ? 'ring-2 ring-east shadow-[var(--shadow-lift)]' : 'opacity-85 hover:opacity-100'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="size-3 shrink-0 rounded-full" style={{ background: p.accent }} />
                    <span className="truncate text-[14px] font-bold text-ink">{p.name}</span>
                  </div>
                  <p className="mt-0.5 truncate text-[11.5px] text-mute">{p.sub}</p>
                </div>
                <span className="ml-2 shrink-0 rounded-full bg-white/55 px-2.5 py-0.5 text-[11px] font-semibold text-[#0b1f33]">
                  {active ? '当前卡包' : p.badge}
                </span>
              </button>
            )
          })}
        </div>
      )}

      {/* MAIN LIQUID GLASS BLIND-BOX STAGE (matches reference video gameplay over glassmorphism!) */}
      <div className="glass relative flex min-h-[540px] flex-col items-center justify-between overflow-hidden rounded-[32px] px-4 py-7 sm:min-h-[580px] sm:px-8">
        {/* Stage Header Subtitle */}
        <div className="text-center">
          <p className="text-[11.5px] font-semibold tracking-[0.22em] text-mute uppercase">
            {stage === 'showcase' && pulled ? `FIGURE BOX · ${pulled.figure.categoryLabel} · ${pulled.figure.code}` : `COGREL FIGURE BOX · ${pack.name}`}
          </p>
          {stage === 'showcase' && pulled && (
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="mt-1">
              <h2 className="font-display text-[28px] font-bold text-ink">{pulled.figure.name}</h2>
              <p className="mt-0.5 flex items-center justify-center gap-2 text-[12.5px] text-mute">
                <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white" style={{ background: RARITY_META[pulled.figure.rarity].bg }}>
                  {RARITY_META[pulled.figure.rarity].label}
                </span>
                <span>{pulled.figure.alias}</span>
                <span className="inline-flex items-center gap-0.5 text-jade font-semibold">
                  <Check className="size-3.5" /> {pulled.isNew ? '新解锁并加入图鉴' : `已收集 ×${pulled.count}`}
                </span>
              </p>
            </motion.div>
          )}
        </div>

        {/* Center Visual Object */}
        <div className="relative my-2 flex flex-1 items-center justify-center">
          <AnimatePresence mode="wait">
            {(stage === 'seal' || stage === 'pull') && (
              <motion.div
                key="box"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.18, filter: 'blur(8px)' }}
                transition={{ duration: 0.35 }}
              >
                <CrystalBlindBox
                  packName={pack.name}
                  packBadge={pack.badge}
                  gradient={pack.gradient}
                  accent={pack.accent}
                  tear={tear}
                  pull={pull}
                />
              </motion.div>
            )}

            {stage === 'flip' && pulled && (
              <motion.div
                key="card-flip"
                initial={{ opacity: 0, y: 50, scale: 0.72 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: 'spring', bounce: 0.25, duration: 0.6 }}
              >
                <HoloFigureCard figure={pulled.figure} flip={flip} />
              </motion.div>
            )}

            {stage === 'showcase' && pulled && (
              <motion.div
                key={`showcase-${viewMode}`}
                initial={{ opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }}
              >
                {viewMode === 'figurine' ? (
                  <FigureDiorama3D figure={pulled.figure} zoom={zoom} />
                ) : (
                  <div style={{ transform: `scale(${zoom})` }} className="transition-transform duration-200">
                    <HoloFigureCard figure={pulled.figure} flip={1} />
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Tactile Control Area (Exact Reference Video 4-Step Sliders + Dock) */}
        <div className="flex w-full flex-col items-center">
          {stage === 'seal' && (
            canDraw ? (
              <HorizontalSlider
                label="撕开封条 →"
                value={tear}
                onChange={setTear}
                onComplete={() => { setTear(1); setStage('pull') }}
              />
            ) : (
              <div className="glass-soft flex flex-wrap items-center justify-center gap-3 rounded-full px-5 py-2.5 text-[13px] text-ink">
                <span>
                  {state && state.dailyDrawn >= state.dailyLimit
                    ? `今日已抽满 ${state.dailyLimit} 张上限，明天再来开盲盒！`
                    : '抽卡机会已用完：发 1 篇文章或等待 3 分钟浏览进度条充满即可 +1 抽'}
                </span>
                <button type="button" onClick={() => openPublish()} className="press brand-gradient h-8 rounded-full px-3.5 text-[12px] font-semibold text-white">
                  去发文章 +1 抽
                </button>
              </div>
            )
          )}

          {stage === 'pull' && (
            <VerticalSpringSlider
              label={drawing ? '开启中...' : '下拉弹出 ↓'}
              value={pull}
              onChange={setPull}
              onComplete={() => { setPull(1); executeDraw() }}
            />
          )}

          {stage === 'flip' && (
            <HorizontalSlider
              label="翻转卡片 →"
              value={flip}
              onChange={setFlip}
              onComplete={completeFlip}
            />
          )}

          {stage === 'showcase' && pulled && (
            <div className="glass-soft flex flex-wrap items-center justify-center gap-2 rounded-full p-1.5 shadow-lg">
              {/* Zoom - 100% + */}
              <div className="inline-flex items-center gap-1 rounded-full bg-white/45 px-2 py-1 text-[12px] font-semibold text-[#0b1f33]">
                <button type="button" aria-label="缩小" onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.1).toFixed(2)))} className="press grid size-6 place-items-center rounded-full hover:bg-white/70">
                  <Minus className="size-3.5" />
                </button>
                <span className="w-10 text-center tabular-nums">{Math.round(zoom * 100)}%</span>
                <button type="button" aria-label="放大" onClick={() => setZoom((z) => Math.min(1.25, +(z + 0.1).toFixed(2)))} className="press grid size-6 place-items-center rounded-full hover:bg-white/70">
                  <Plus className="size-3.5" />
                </button>
              </div>

              {/* Toggle Card <-> 3D Figurine */}
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === 'figurine' ? 'card' : 'figurine'))}
                className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-white/75 px-4 text-[12.5px] font-semibold text-[#0b1f33] hover:bg-white"
              >
                <Layers className="size-3.5 text-east" />
                {viewMode === 'figurine' ? '切换卡片' : '切换手办'}
              </button>

              {/* Share */}
              <button
                type="button"
                onClick={sharePulled}
                className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-white/75 px-4 text-[12.5px] font-semibold text-[#0b1f33] hover:bg-white"
              >
                <Share2 className="size-3.5 text-east" /> 分享这一盒
              </button>

              {/* Redraw / New Pack */}
              <button
                type="button"
                onClick={() => resetPack()}
                className="press brand-gradient inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12.5px] font-semibold text-white shadow"
              >
                <RotateCcw className="size-3.5" /> 重新抽卡包
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 500-Figure Collection Dex Modal */}
      <ModalShell open={dexOpen} onClose={() => setDexOpen(false)} maxWidthClass="max-w-[920px]" ariaLabel="Cogrel 500款盲盒图鉴">
        <div className="flex items-center justify-between border-b border-sky-900/[0.08] px-6 py-4">
          <div>
            <h2 className="text-[18px] font-bold text-ink">Cogrel 人物潮玩图鉴（已收集 {state?.totalUnlocked ?? 0} / 500）</h2>
            <p className="text-[12.5px] text-mute">涵盖古今中外 10 大领域共 500 款原创风格化公仔，点击已解锁款可回到 3D 展示台欣赏</p>
          </div>
          <button type="button" onClick={() => setDexOpen(false)} className="press grid size-8 place-items-center rounded-full text-mute hover:bg-sky-900/[0.06]">
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-3 border-b border-sky-900/[0.06] bg-sky-50/40 px-6 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex h-9 flex-1 items-center rounded-full bg-white px-3 ring-1 ring-sky-900/10 sm:max-w-[240px]">
              <Search className="size-3.5 text-mute" />
              <input value={dexQuery} onChange={(e) => setDexQuery(e.target.value)} placeholder="搜索 500 位人物或编号..." className="ml-2 w-full bg-transparent text-[13px] outline-none" />
            </div>
            {(['all', 'SSR', 'SR', 'R', 'N'] as const).map((r) => (
              <button key={r} type="button" onClick={() => setDexRarity(r)}
                className={`press h-8 rounded-full px-3 text-[12px] font-semibold ${dexRarity === r ? 'bg-[#0b1f33] text-white' : 'bg-white text-ink-2 ring-1 ring-sky-900/10'}`}>
                {r === 'all' ? '全部稀有度' : r}
              </button>
            ))}
            <label className="ml-auto inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] font-medium text-ink">
              <input type="checkbox" checked={dexOwnedOnly} onChange={(e) => setDexOwnedOnly(e.target.checked)} className="size-4 accent-east" />
              仅看已解锁
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => setDexCat('all')} className={`press h-7 rounded-full px-2.5 text-[11.5px] font-medium ${dexCat === 'all' ? 'bg-east text-white' : 'bg-white text-ink-2 ring-1 ring-sky-900/10'}`}>
              全部 500 款
            </button>
            {FIGURE_CATEGORIES.map((c) => (
              <button key={c.id} type="button" onClick={() => setDexCat(c.id)} className={`press h-7 rounded-full px-2.5 text-[11.5px] font-medium ${dexCat === c.id ? 'bg-east text-white' : 'bg-white text-ink-2 ring-1 ring-sky-900/10'}`}>
                {c.label} (50)
              </button>
            ))}
          </div>
        </div>

        <div className="no-scrollbar grid max-h-[56dvh] grid-cols-2 gap-3 overflow-y-auto p-6 sm:grid-cols-3 md:grid-cols-4">
          {dexFiltered.slice(0, 120).map((f) => {
            const cnt = ownedMap.get(f.id) || 0
            const unlocked = cnt > 0
            return (
              <button
                key={f.id}
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  setPulled({ figure: f, isNew: false, count: cnt })
                  setStage('showcase')
                  setViewMode('figurine')
                  setDexOpen(false)
                }}
                className={`flex flex-col items-center rounded-2xl p-3 text-center transition-all ${
                  unlocked
                    ? 'press bg-white ring-1 ring-sky-500/20 shadow-sm hover:-translate-y-0.5 hover:shadow-md'
                    : 'cursor-default bg-sky-900/[0.04] opacity-65'
                }`}
              >
                <div className="flex w-full items-center justify-between text-[10px] font-bold">
                  <span className="font-mono text-mute">{f.code}</span>
                  <span className="rounded-full px-1.5 py-0.5 text-white" style={{ background: RARITY_META[f.rarity].bg }}>{f.rarity}</span>
                </div>
                <div className={`my-1 ${unlocked ? '' : 'grayscale opacity-35 blur-[1px]'}`}>
                  <ChibiToySvg figure={f} size={74} />
                </div>
                <p className="truncate w-full text-[13px] font-bold text-ink">{f.name}</p>
                <p className="truncate w-full text-[11px] text-mute">{unlocked ? `${f.alias} · ×${cnt}` : '未解锁'}</p>
              </button>
            )
          })}
          {dexFiltered.length > 120 && (
            <p className="col-span-full py-2 text-center text-[12px] text-mute">
              当前筛选共 {dexFiltered.length} 款，已展示前 120 款，可按上方 10 个分类或关键词精确查找。
            </p>
          )}
        </div>
      </ModalShell>
    </section>
  )
}

/** 1:1 Pointer-tracked Horizontal Slider (Stage 1 撕开封条 & Stage 3 翻转卡片) */
function HorizontalSlider({
  label,
  value,
  onChange,
  onComplete,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  onComplete: () => void
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const completed = useRef(false)

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current
    if (!el || completed.current) return
    const rect = el.getBoundingClientRect()
    const thumbW = 54
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left - thumbW / 2) / (rect.width - thumbW)))
    onChange(ratio)
    if (ratio >= 0.88) {
      completed.current = true
      dragging.current = false
      onChange(1)
      onComplete()
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <span className="text-[12.5px] font-semibold tracking-wide text-ink">{label}</span>
      <div
        ref={trackRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          dragging.current = true
          completed.current = false
          updateFromClientX(e.clientX)
        }}
        onPointerMove={(e) => { if (dragging.current) updateFromClientX(e.clientX) }}
        onPointerUp={(e) => {
          try { e.currentTarget.releasePointerCapture(e.pointerId) } catch {}
          if (!completed.current) onChange(0)
          dragging.current = false
        }}
        onPointerCancel={() => {
          if (!completed.current) onChange(0)
          dragging.current = false
        }}
        style={{ touchAction: 'none' }}
        className="glass-soft relative h-[48px] w-[260px] cursor-pointer overflow-hidden rounded-full p-1.5 shadow-inner sm:w-[290px]"
      >
        <div
          className="pointer-events-none absolute inset-y-1.5 left-1.5 rounded-full bg-gradient-to-r from-sky-400/45 to-cyan-300/60"
          style={{ width: `calc(${value} * (100% - 12px) + 12px)` }}
        />
        <div className="relative h-9 w-full">
          <div
            role="slider"
            aria-label={label}
            aria-valuenow={Math.round(value * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'ArrowRight') { onChange(1); onComplete() } }}
            style={{ left: `calc(${value} * (100% - 54px))` }}
            className="absolute top-0 grid h-9 w-[54px] place-items-center rounded-full bg-white text-[#0b1f33] shadow-[0_6px_16px_rgba(11,31,51,0.28)]"
          >
            <ChevronRight className="size-4" />
          </div>
        </div>
      </div>
    </div>
  )
}

/** 1:1 Pointer-tracked Vertical Spring Slider (Stage 2 下拉弹出 ↓) */
function VerticalSpringSlider({
  label,
  value,
  onChange,
  onComplete,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  onComplete: () => void
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const completed = useRef(false)

  const updateFromClientY = (clientY: number) => {
    const el = trackRef.current
    if (!el || completed.current) return
    const rect = el.getBoundingClientRect()
    const thumbH = 40
    const ratio = Math.max(0, Math.min(1, (clientY - rect.top - thumbH / 2) / (rect.height - thumbH)))
    onChange(ratio)
    if (ratio >= 0.85) {
      completed.current = true
      dragging.current = false
      onChange(1)
      onComplete()
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <span className="text-[12.5px] font-semibold tracking-wide text-ink">{label}</span>
      <div
        ref={trackRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          dragging.current = true
          completed.current = false
          updateFromClientY(e.clientY)
        }}
        onPointerMove={(e) => { if (dragging.current) updateFromClientY(e.clientY) }}
        onPointerUp={(e) => {
          try { e.currentTarget.releasePointerCapture(e.pointerId) } catch {}
          if (!completed.current) onChange(0)
          dragging.current = false
        }}
        onPointerCancel={() => {
          if (!completed.current) onChange(0)
          dragging.current = false
        }}
        style={{ touchAction: 'none' }}
        className="glass-soft relative flex h-[112px] w-[54px] cursor-pointer flex-col items-center overflow-hidden rounded-2xl p-1.5 shadow-inner"
      >
        {/* Coiled spring visual underneath thumb */}
        <svg viewBox="0 0 36 80" className="pointer-events-none absolute inset-x-2 bottom-2 top-8 opacity-45" aria-hidden>
          <path d="M4 6 L32 16 L4 26 L32 36 L4 46 L32 56 L4 66" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div
          role="slider"
          aria-label={label}
          aria-valuenow={Math.round(value * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'ArrowDown') { onChange(1); onComplete() } }}
          style={{ transform: `translateY(${value * 60}px)` }}
          className="relative z-10 grid h-10 w-10 place-items-center rounded-xl bg-white text-[#0b1f33] shadow-[0_6px_16px_rgba(11,31,51,0.3)]"
        >
          <ArrowDown className="size-4" />
        </div>
      </div>
    </div>
  )
}
