import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import {
  Gift, Sparkles, RotateCcw, Share2, Layers, BookOpen, Minus, Plus, Clock, PenSquare,
  Search, X, Lock, Check, ChevronRight, ArrowDown, Volume2, VolumeX, PartyPopper,
} from 'lucide-react'
import { toast } from 'sonner'
import { api, type GachaState } from '../lib/api'
import {
  ALL_FIGURES, FIGURE_BY_ID, FIGURE_CATEGORIES, PACK_THEMES, RARITY_META, RARITY_ORDER,
  type Figure, type FigureCategory, type Rarity,
} from '../data/figures'
import { useApp } from '../lib/ctx'
import {
  isGachaMuted, playBoxPop, playMorphChime, playSpringTick, playTearTick, setGachaMuted,
} from '../lib/gachaSfx'
import { getPixelPortraitDataUrl } from '../lib/pixelPortrait'
import { ModalShell } from './ModalShell'
import { BlindBox3DStage, type BoxStage } from './BlindBox3DStage'
import { HoloCollectorCard } from './HoloCollectorCard'

function portraitUrlOf(name: string) {
  return `/api/gacha/portrait?name=${encodeURIComponent(name)}`
}

/** GitHub high-star canvas-confetti celebratory cannons scaled by rarity tier (N -> SP) */
function fireRarityConfetti(rarity: Rarity) {
  try {
    if (rarity === 'SP') {
      const colors = ['#fde047', '#f59e0b', '#f472b6', '#38bdf8', '#ffffff']
      confetti({ particleCount: 90, spread: 80, origin: { y: 0.62 }, colors, shapes: ['star', 'circle'] })
      setTimeout(() => {
        confetti({ particleCount: 65, angle: 60, spread: 62, origin: { x: 0.08, y: 0.68 }, colors, shapes: ['star', 'circle'] })
        confetti({ particleCount: 65, angle: 120, spread: 62, origin: { x: 0.92, y: 0.68 }, colors, shapes: ['star', 'circle'] })
      }, 220)
      setTimeout(() => {
        confetti({ particleCount: 80, spread: 110, startVelocity: 45, origin: { y: 0.55 }, colors })
      }, 480)
    } else if (rarity === 'SSR') {
      const colors = ['#fef08a', '#f59e0b', '#fb923c', '#ffffff']
      confetti({ particleCount: 75, spread: 72, origin: { y: 0.64 }, colors, shapes: ['star', 'circle'] })
      setTimeout(() => {
        confetti({ particleCount: 45, angle: 62, spread: 55, origin: { x: 0.12, y: 0.7 }, colors })
        confetti({ particleCount: 45, angle: 118, spread: 55, origin: { x: 0.88, y: 0.7 }, colors })
      }, 240)
    } else if (rarity === 'S' || rarity === 'SR') {
      const colors = rarity === 'S' ? ['#fda4af', '#f43f5e', '#c084fc', '#ffffff'] : ['#ddd6fe', '#8b5cf6', '#38bdf8', '#ffffff']
      confetti({ particleCount: 55, angle: 64, spread: 55, origin: { x: 0.18, y: 0.7 }, colors })
      confetti({ particleCount: 55, angle: 116, spread: 55, origin: { x: 0.82, y: 0.7 }, colors })
    } else {
      const colors = ['#bae6fd', '#38bdf8', '#e2e8f0', '#ffffff']
      confetti({ particleCount: 42, spread: 65, origin: { y: 0.68 }, colors })
    }
  } catch {}
}

export function BlindBoxPage() {
  const { openPublish, refreshKey, bumpRefresh } = useApp()
  const [state, setState] = useState<GachaState | null>(null)
  const [loading, setLoading] = useState(true)

  const [packId, setPackId] = useState(PACK_THEMES[0].id)
  const [stage, setStage] = useState<BoxStage>('seal')
  const [tear, setTear] = useState(0) // 0..1
  const [pull, setPull] = useState(0) // 0..1
  const [flip, setFlip] = useState(0) // 0..1
  const [viewMode, setViewMode] = useState<'figurine' | 'card'>('figurine')
  const [zoom, setZoom] = useState(1)
  const [morphNonce, setMorphNonce] = useState(0)
  const [muted, setMuted] = useState(() => isGachaMuted())

  const [pulled, setPulled] = useState<{ figure: Figure; isNew: boolean; count: number } | null>(null)
  const [portraitImg, setPortraitImg] = useState<HTMLImageElement | null>(null)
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

  // Load real editorial portrait whenever a figure is pulled or selected from Dex
  useEffect(() => {
    setPortraitImg(null)
    if (!pulled?.figure) return
    let cancelled = false
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (!cancelled && img.naturalWidth > 40) setPortraitImg(img)
    }
    img.src = portraitUrlOf(pulled.figure.name)
    return () => { cancelled = true }
  }, [pulled?.figure.id, pulled?.figure.name])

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
    setPortraitImg(null)
  }

  const executeDraw = async () => {
    if (drawing) return
    setDrawing(true)
    try {
      const res = await api.gacha.draw(packId)
      const fig = FIGURE_BY_ID.get(res.figureId) ?? ALL_FIGURES[0]
      setPulled({ figure: fig, isNew: res.isNew, count: res.count })
      setState(res.state)
      playBoxPop()
      setStage('ejecting')
      bumpRefresh()
      setTimeout(() => {
        setFlip(0)
        setStage('flip')
      }, 640)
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
    const r = pulled?.figure.rarity ?? 'N'
    playMorphChime(r === 'SP' || r === 'SSR' || r === 'S' || r === 'SR')
    fireRarityConfetti(r)
    setTimeout(() => {
      setStage('showcase')
      setViewMode('card')
      setMorphNonce((n) => n + 1)
    }, 520)
  }

  const toggleViewMode = () => {
    const next = viewMode === 'figurine' ? 'card' : 'figurine'
    playMorphChime(false)
    setViewMode(next)
    setMorphNonce((n) => n + 1)
  }

  const sharePulled = async () => {
    if (!pulled) return
    const text = `我在 Cogrel 开盲盒抽到了【${pulled.figure.rarity} · ${pulled.figure.name}（${pulled.figure.alias}）】编号 ${pulled.figure.code}/500！来 Cogrel 发文或浏览 3 分钟一起开盲盒：${location.origin}`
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
            管理员当前关闭了盲盒抽卡功能。你之前收集的所有人物手办与卡牌均已安全保存，待管理员重新开启后即可继续抽取与查看。
          </p>
        </div>
      </section>
    )
  }

  const ownedMap = new Map((state?.collection || []).map((c) => [c.figureId, c.count]))
  const modelSet = new Set(state?.modelIds || [])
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
    <section className="mx-auto max-w-[1140px] space-y-4 pb-16 pt-2">
      {/* Top Glass HUD: Tickets, 3-Min Timer, Daily Cap, Collection Dex & SFX */}
      <div className="glass flex flex-wrap items-center justify-between gap-3 rounded-[24px] px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className="brand-gradient grid size-10 place-items-center rounded-2xl text-white shadow-md">
            <Gift className="size-5" />
          </span>
          <div>
            <h1 className="font-display text-[20px] font-bold leading-tight text-ink sm:text-[22px]">
              Cogrel 潮玩盲盒 · 500 款古今中外人物
            </h1>
            <p className="text-[12px] text-mute">
              发表 1 篇文章 +1 抽 · 浏览满 3 分钟 +1 抽 · 每日上限 30 张
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="glass-soft flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12.5px]">
            <Sparkles className="size-3.5 text-amber-500" />
            <span className="text-mute">可用机会</span>
            <b className="text-[15px] tabular-nums text-ink">{state?.tickets ?? 0}</b>
            <span className="text-[11px] text-mute">· 今日 {state?.dailyDrawn ?? 0}/{state?.dailyLimit ?? 30}</span>
          </div>

          <div className="glass-soft flex items-center gap-2 rounded-full px-3 py-1.5 text-[12px]" title="保持在站内活跃浏览满 3 分钟自动发放 +1 抽">
            <Clock className="size-3.5 text-east" />
            <span className="font-mono tabular-nums text-ink">{fmtTime(localSec)} / 03:00</span>
            <div className="h-1.5 w-12 overflow-hidden rounded-full bg-sky-900/15">
              <div
                className="h-full rounded-full bg-east transition-[width] duration-700"
                style={{ width: `${Math.min(100, (localSec / (state?.browseTarget || 180)) * 100)}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDexOpen(true)}
            className="press glass-soft inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold text-ink hover:bg-white/60"
          >
            <BookOpen className="size-3.5 text-east" />
            图鉴 {state?.totalUnlocked ?? 0}/500
          </button>

          <button
            type="button"
            onClick={() => openPublish()}
            className="press brand-gradient inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold text-white shadow-sm hover:brightness-105"
          >
            <PenSquare className="size-3.5" /> 发文领 +1 抽
          </button>

          <button
            type="button"
            aria-label={muted ? '开启音效' : '静音'}
            onClick={() => { const next = !muted; setMuted(next); setGachaMuted(next) }}
            className="press glass-soft grid size-9 place-items-center rounded-full text-ink hover:bg-white/60"
          >
            {muted ? <VolumeX className="size-4 text-mute" /> : <Volume2 className="size-4 text-east" />}
          </button>
        </div>
      </div>

      {/* Pack Theme Switcher (Redraw / Switch Pack) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {PACK_THEMES.map((p) => {
          const active = p.id === packId
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => resetPack(p.id)}
              className={`press flex items-center justify-between rounded-2xl px-4 py-3 text-left transition-all ${
                active
                  ? 'glass ring-2 ring-white shadow-md'
                  : 'glass-soft opacity-80 hover:opacity-100'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full" style={{ background: p.accent }} />
                  <span className="truncate text-[13.5px] font-bold text-ink">{p.name}</span>
                </div>
                <p className="mt-0.5 truncate text-[11.5px] text-mute">{p.sub}</p>
              </div>
              <span className="ml-2 shrink-0 rounded-full bg-white/75 px-2.5 py-0.5 text-[11px] font-semibold text-[#0b1f33]">
                {active ? '当前卡包' : p.badge}
              </span>
            </button>
          )
        })}
      </div>

      {/* MAIN LIQUID GLASS 3D BLIND-BOX STAGE */}
      <div className="glass relative flex min-h-[550px] flex-col items-center justify-between overflow-hidden rounded-[32px] px-4 py-6 sm:min-h-[600px] sm:px-8">
        {/* Stage Header / Figure Reveal Title (exact clean editorial hierarchy of 00:13) */}
        <div className="z-10 text-center">
          {stage === 'showcase' && pulled ? (
            <>
              <p className="text-[11px] font-semibold tracking-[0.22em] text-mute uppercase">
                FIGURE BOX · {pulled.figure.categoryLabel} · VOL.01
              </p>
              <h2 className="font-display mt-1 text-[28px] font-bold text-ink sm:text-[34px]">
                {pulled.figure.name}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 text-[12px]">
                <span className="rounded-full px-2.5 py-0.5 font-bold text-white shadow-sm" style={{ background: RARITY_META[pulled.figure.rarity].bg }}>
                  {RARITY_META[pulled.figure.rarity].label}
                </span>
                <span className="font-medium text-ink">{pulled.figure.alias}</span>
                <span className="inline-flex items-center gap-1 text-mute">
                  <Check className="size-3.5 text-jade" />
                  {pulled.isNew ? '1 张卡牌已加入收藏' : `已收集 ×${pulled.count}`}
                </span>
              </div>
            </>
          ) : (
            <p className="text-[11.5px] font-semibold tracking-[0.28em] text-mute uppercase">
              FIGURE BOX · {pack.name}
            </p>
          )}
        </div>

        {/* REAL-TIME THREE.JS 3D STAGE OR RETINA-CRISP LENTICULAR FOIL CARD */}
        <div className="relative z-10 flex w-full flex-1 flex-col items-center justify-center">
          {stage === 'showcase' && viewMode === 'card' && pulled ? (
            <div className="flex flex-col items-center">
              <HoloCollectorCard
                figure={pulled.figure}
                portraitUrl={portraitUrlOf(pulled.figure.name)}
                zoom={zoom}
              />
              {/* Celebratory Settlement Pill (结算组件) */}
              <div className="mt-1 inline-flex items-center gap-2 rounded-full bg-white/75 px-3.5 py-1 text-[11.5px] font-semibold text-[#0b1f33] shadow-sm ring-1 ring-white">
                <PartyPopper className="size-3.5 text-amber-500" />
                <span>{pulled.isNew ? '🎉 解锁全新典藏卡' : `✨ 重复获得 · 当前共 ×${pulled.count}`}</span>
                <span className="text-[#5a7794]">·</span>
                <button
                  type="button"
                  onClick={() => fireRarityConfetti(pulled.figure.rarity)}
                  className="text-east hover:underline"
                >
                  再放一次彩炮
                </button>
              </div>
            </div>
          ) : (
            <BlindBox3DStage
              stage={stage}
              packName={pack.name}
              packBadge={pack.badge}
              accent={pack.accent}
              tear={tear}
              pull={pull}
              flip={flip}
              figure={pulled?.figure ?? null}
              hasCustomModel={Boolean(pulled && modelSet.has(pulled.figure.id))}
              viewMode={viewMode}
              zoom={zoom}
              morphNonce={morphNonce}
              portraitImg={portraitImg}
            />
          )}
          {stage === 'showcase' && viewMode === 'figurine' && (
            <p className="pointer-events-none absolute bottom-1 text-[11.5px] text-mute/90">
              按住拖动可 360° 旋转欣赏 1:1 雕塑级建筑手办台
            </p>
          )}
        </div>

        {/* BOTTOM TACTILE CONTROLS (Exact 4-Stage Reference Mechanics) */}
        <div className="z-10 flex w-full flex-col items-center pt-1">
          {stage === 'seal' && (
            canDraw ? (
              <HorizontalSlider
                label="撕开封条 →"
                value={tear}
                onChange={(v) => setTear(v)}
                onTick={(v) => playTearTick(v)}
                onComplete={() => { setTear(1); setStage('pull'); setPull(0) }}
              />
            ) : (
              <div className="glass-soft flex flex-wrap items-center justify-center gap-3 rounded-2xl px-5 py-3 text-[13px] text-ink">
                <span>
                  {state && state.dailyDrawn >= state.dailyLimit
                    ? '今日 30 张抽卡上限已达成，明天再来吧！'
                    : '暂无可用抽卡机会：发表 1 篇文章或浏览满 3 分钟即可自动 +1 抽'}
                </span>
                <button
                  type="button"
                  onClick={() => openPublish()}
                  className="press brand-gradient inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-[12px] font-semibold text-white"
                >
                  <PenSquare className="size-3.5" /> 去发文领抽卡
                </button>
              </div>
            )
          )}

          {stage === 'pull' && (
            <VerticalSpringSlider
              label={drawing ? '正在弹出盲盒...' : '下拉弹出 ↓'}
              value={pull}
              onChange={(v) => setPull(v)}
              onTick={(v) => playSpringTick(v)}
              onComplete={executeDraw}
            />
          )}

          {stage === 'ejecting' && (
            <p className="animate-pulse text-[12.5px] font-semibold tracking-wider text-ink">
              正在开启盲盒...
            </p>
          )}

          {stage === 'flip' && (
            <HorizontalSlider
              label="翻转卡片 →"
              value={flip}
              onChange={(v) => setFlip(v)}
              onTick={(v) => playTearTick(v)}
              onComplete={completeFlip}
            />
          )}

          {stage === 'showcase' && pulled && (
            <div className="glass-soft flex flex-wrap items-center justify-center gap-2 rounded-full p-1.5 shadow-lg">
              {/* Zoom - 100% + */}
              <div className="inline-flex items-center gap-1 rounded-full bg-white/55 px-2 py-1 text-[12px] font-semibold text-[#0b1f33]">
                <button type="button" aria-label="缩小" onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.1).toFixed(2)))} className="press grid size-6 place-items-center rounded-full hover:bg-white/80">
                  <Minus className="size-3.5" />
                </button>
                <span className="w-10 text-center tabular-nums">{Math.round(zoom * 100)}%</span>
                <button type="button" aria-label="放大" onClick={() => setZoom((z) => Math.min(1.25, +(z + 0.1).toFixed(2)))} className="press grid size-6 place-items-center rounded-full hover:bg-white/80">
                  <Plus className="size-3.5" />
                </button>
              </div>

              {/* Toggle Card <-> 3D Figurine (with 00:18 sparkle morph!) */}
              <button
                type="button"
                onClick={toggleViewMode}
                className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-white/80 px-4 text-[12.5px] font-semibold text-[#0b1f33] hover:bg-white"
              >
                <Layers className="size-3.5 text-east" />
                {viewMode === 'figurine' ? '切换卡片' : '切换手办'}
              </button>

              {/* Share */}
              <button
                type="button"
                onClick={sharePulled}
                className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-white/80 px-4 text-[12.5px] font-semibold text-[#0b1f33] hover:bg-white"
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
      <ModalShell open={dexOpen} onClose={() => setDexOpen(false)} maxWidthClass="max-w-[940px]" ariaLabel="Cogrel 500款盲盒图鉴">
        <div className="flex items-center justify-between border-b border-sky-900/[0.08] px-6 py-4">
          <div>
            <h2 className="text-[18px] font-bold text-ink">Cogrel 人物潮玩图鉴（已收集 {state?.totalUnlocked ?? 0} / 500）</h2>
            <p className="text-[12.5px] text-mute">涵盖古今中外 10 大领域共 500 位传奇人物，点击已解锁款可回到 3D 展示台旋转欣赏</p>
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
            {(['all', ...RARITY_ORDER] as const).map((r) => (
              <button key={r} type="button" onClick={() => setDexRarity(r)}
                className={`press h-8 rounded-full px-3 text-[12px] font-semibold ${dexRarity === r ? 'bg-[#0b1f33] text-white' : 'bg-white text-ink-2 ring-1 ring-sky-900/10'}`}>
                {r === 'all' ? '全部 6 级' : r === 'SP' ? 'SP (30限定)' : r}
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
              <DexCardTile
                key={f.id}
                figure={f}
                count={cnt}
                unlocked={unlocked}
                onSelect={() => {
                  setPulled({ figure: f, isNew: false, count: cnt })
                  setStage('showcase')
                  setViewMode('figurine')
                  setMorphNonce((n) => n + 1)
                  setDexOpen(false)
                }}
              />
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

/** Sleek Collector Card Tile inside the 500-Figure Dex (shows real portrait when unlocked, sealed metallic silhouette when locked) */
function DexCardTile({
  figure,
  count,
  unlocked,
  onSelect,
}: {
  figure: Figure
  count: number
  unlocked: boolean
  onSelect: () => void
}) {
  const [imgOk, setImgOk] = useState(true)
  const [c1, c2] = figure.palette
  const pixelUrl = useMemo(() => (unlocked ? getPixelPortraitDataUrl(figure) : ''), [figure, unlocked])
  return (
    <button
      type="button"
      disabled={!unlocked}
      onClick={onSelect}
      className={`flex flex-col items-center rounded-2xl p-2.5 text-center transition-all ${
        unlocked
          ? 'press bg-white ring-1 ring-sky-500/25 shadow-sm hover:-translate-y-0.5 hover:shadow-md'
          : 'cursor-default bg-sky-900/[0.04] opacity-70'
      }`}
    >
      <div className="flex w-full items-center justify-between text-[10px] font-bold">
        <span className="font-mono text-mute">{figure.code}</span>
        <span className="rounded-full px-1.5 py-0.5 text-white" style={{ background: RARITY_META[figure.rarity].bg }}>{figure.rarity}</span>
      </div>
      <div
        className="relative my-2 flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl"
        style={{ background: unlocked ? `linear-gradient(135deg, ${c1}, ${c2})` : 'linear-gradient(135deg, #cbd5e1, #94a3b8)' }}
      >
        {unlocked ? (
          imgOk ? (
            <img
              src={portraitUrlOf(figure.name)}
              alt={figure.name}
              loading="lazy"
              onError={() => setImgOk(false)}
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <img
              src={pixelUrl}
              alt={`${figure.name} 像素风`}
              className="h-full w-full object-cover object-top"
              style={{ imageRendering: 'pixelated' }}
            />
          )
        ) : (
          <span className="font-display text-[26px] font-bold text-white/85 drop-shadow">?</span>
        )}
      </div>
      <p className="w-full truncate text-[13px] font-bold text-ink">{figure.name}</p>
      <p className="w-full truncate text-[11px] text-mute">{unlocked ? `${figure.alias} · ×${count}` : '待解锁'}</p>
    </button>
  )
}

/**
 * 1:1 Pointer-tracked Horizontal Slider matching reference video 00:01-00:03 & 00:09-00:11
 * Includes smooth spring-back on early release and tactile tick audio feedback!
 */
function HorizontalSlider({
  label,
  value,
  onChange,
  onTick,
  onComplete,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  onTick?: (v: number) => void
  onComplete: () => void
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const completed = useRef(false)
  const lastTick = useRef(0)

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current
    if (!el || completed.current) return
    const rect = el.getBoundingClientRect()
    const thumbW = 56
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left - thumbW / 2) / (rect.width - thumbW)))
    if (Math.abs(ratio - lastTick.current) >= 0.065) {
      lastTick.current = ratio
      onTick?.(ratio)
    }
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
      <span className="text-[12.5px] font-semibold tracking-wider text-ink">{label}</span>
      <div
        ref={trackRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          dragging.current = true
          completed.current = false
          lastTick.current = 0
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
        className="relative h-[48px] w-[268px] cursor-pointer overflow-hidden rounded-2xl border border-white/60 bg-[#0b1f33]/35 p-1.5 shadow-[inset_0_2px_10px_rgba(11,31,51,0.35)] backdrop-blur-md sm:w-[300px]"
      >
        <div
          className="pointer-events-none absolute inset-y-1.5 left-1.5 rounded-xl bg-gradient-to-r from-sky-300/60 via-cyan-200/70 to-white/80 transition-[width] duration-75"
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
            style={{ left: `calc(${value} * (100% - 56px))` }}
            className="absolute top-0 grid h-9 w-[56px] place-items-center rounded-xl bg-white text-[#0b1f33] shadow-[0_6px_18px_rgba(11,31,51,0.35)]"
          >
            <ChevronRight className="size-4" />
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * 1:1 Pointer-tracked Vertical Coiled-Spring Slider matching reference video 00:05-00:07!
 * The metallic spring coils physically compress downward as you pull!
 */
function VerticalSpringSlider({
  label,
  value,
  onChange,
  onTick,
  onComplete,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  onTick?: (v: number) => void
  onComplete: () => void
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const completed = useRef(false)
  const lastTick = useRef(0)

  const updateFromClientY = (clientY: number) => {
    const el = trackRef.current
    if (!el || completed.current) return
    const rect = el.getBoundingClientRect()
    const thumbH = 42
    const ratio = Math.max(0, Math.min(1, (clientY - rect.top - thumbH / 2) / (rect.height - thumbH)))
    if (Math.abs(ratio - lastTick.current) >= 0.08) {
      lastTick.current = ratio
      onTick?.(ratio)
    }
    onChange(ratio)
    if (ratio >= 0.85) {
      completed.current = true
      dragging.current = false
      onChange(1)
      onComplete()
    }
  }

  // Dynamic spring compression geometry underneath thumb
  const thumbTravel = value * 62
  const springTop = 44 + thumbTravel
  const springBottom = 112
  const springH = Math.max(10, springBottom - springTop)
  const coils = 6
  const pts: string[] = []
  for (let i = 0; i <= coils * 2; i++) {
    const y = springTop + (i / (coils * 2)) * springH
    const x = i % 2 === 0 ? 7 : 31
    pts.push(`${i === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`)
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <span className="text-[12.5px] font-semibold tracking-wider text-ink">{label}</span>
      <div
        ref={trackRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          dragging.current = true
          completed.current = false
          lastTick.current = 0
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
        className="relative flex h-[120px] w-[54px] cursor-pointer flex-col items-center overflow-hidden rounded-2xl border border-white/60 bg-[#0b1f33]/38 p-1.5 shadow-[inset_0_2px_10px_rgba(11,31,51,0.4)] backdrop-blur-md"
      >
        {/* Dynamically compressing metallic coil spring */}
        <svg viewBox="0 0 38 118" className="pointer-events-none absolute inset-0 h-full w-full text-sky-100/85" aria-hidden>
          <path d={pts.join(' ')} fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>

        <div
          role="slider"
          aria-label={label}
          aria-valuenow={Math.round(value * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'ArrowDown') { onChange(1); onComplete() } }}
          style={{ transform: `translateY(${thumbTravel}px)` }}
          className="relative z-10 grid h-[42px] w-[42px] place-items-center rounded-xl bg-white text-[#0b1f33] shadow-[0_6px_18px_rgba(11,31,51,0.35)]"
        >
          <ArrowDown className="size-4" />
        </div>
      </div>
    </div>
  )
}
