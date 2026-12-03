import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Fish, Sparkles, PenLine, RefreshCw, Minimize2, Heart } from 'lucide-react'
import { useApp } from '../lib/ctx'
import { usePet, type PetKind } from '../lib/store'

const PET_META: Record<PetKind, { name: string; next: PetKind }> = {
  whale: { name: '鲸宝', next: 'jelly' },
  jelly: { name: '璃月', next: 'otter' },
  otter: { name: '贝贝', next: 'whale' },
}

const LINES = {
  zh: {
    pet: [
      '呼噜呼噜～被你摸得好开心！🫧',
      '今天有没有想分享的东西方见闻呀？',
      '记得给喜欢的文章点个赞和收藏哦，作者真的能收到！',
      '拖动我可以带我在屏幕里游泳～🌊',
      '换一张你喜欢的海洋壁纸和文字颜色试试吧！',
    ],
    feed: [
      '哇！香喷喷的小鱼干珍珠，好感度 +5！✨',
      '咕噜咕噜～吃饱啦，陪你一起创作！💙',
      '谢谢投喂！我会帮你守着 Cogrel 的收件箱～',
    ],
    idea: [
      '灵感气泡：写一篇「在国外最让你意外的文化差异」？',
      '灵感气泡：分享一份「跨境新手最容易踩的 3 个坑」！',
      '灵感气泡：推荐一家你去过的宝藏书店或咖啡馆吧～',
      '灵感气泡：整理一个你学外语最有效的小习惯！',
    ],
  },
  en: {
    pet: ['Hehe~ thanks for petting me! 🫧', 'Drag me anywhere to swim across Cogrel! 🌊', 'Every like & bookmark goes straight to the author!'],
    feed: ['Yum!! Sparkling sea treats, mood +5! ✨', 'Full and happy — let’s create something great! 💙'],
    idea: ['Idea bubble: Write about a surprising East–West cultural moment!', 'Idea bubble: Share 3 cross-border tips you wish you knew earlier!'],
  },
  ja: {
    pet: ['なでなでありがとう〜！🫧', 'ドラッグで画面の中を泳げるよ〜🌊', 'いいねや保存は本当に著者に届くよ！'],
    feed: ['わぁ！おいしい海のパール！気分 +5 ✨', 'お腹いっぱい！一緒に執筆しよう💙'],
    idea: ['ヒント：海外で驚いた文化の違いを書いてみよう！', 'ヒント：語学学習で一番効いたコツを共有しよう！'],
  },
  fr: {
    pet: ['Hihi~ merci pour les caresses ! 🫧', 'Fais-moi glisser pour nager sur Cogrel ! 🌊'],
    feed: ['Miam ! Perles marines délicieuses, humeur +5 ✨'],
    idea: ['Idée : Partage une anecdote culturelle Est–Ouest !'],
  },
}

function PetSvg({ kind, happy, blink }: { kind: PetKind; happy: boolean; blink: boolean }) {
  if (kind === 'jelly') {
    return (
      <svg viewBox="0 0 88 88" className="size-[76px] drop-shadow-[0_10px_18px_rgba(14,165,233,0.38)]" aria-hidden>
        <defs>
          <radialGradient id="pet-jelly-dome" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
            <stop offset="45%" stopColor="#a5f3fc" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.82" />
          </radialGradient>
        </defs>
        {/* Swaying tentacles */}
        <path d="M27 52c-3 8 2 14-1 22" fill="none" stroke="#93c5fd" strokeWidth="3" strokeLinecap="round" />
        <path d="M38 54c2 9-3 15 1 24" fill="none" stroke="#c4b5fd" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M50 54c-2 9 3 15-1 24" fill="none" stroke="#67e8f9" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M61 52c3 8-2 14 1 22" fill="none" stroke="#a5b4fc" strokeWidth="3" strokeLinecap="round" />
        {/* Crystal dome */}
        <path d="M16 46C16 26 28 14 44 14s28 12 28 32c0 6-6 9-14 8-5-.7-9 2-14 2s-9-2.7-14-2c-8 1-14-2-14-8Z" fill="url(#pet-jelly-dome)" stroke="rgba(255,255,255,0.9)" strokeWidth="1.8" />
        <ellipse cx="34" cy="24" rx="8" ry="4" fill="rgba(255,255,255,0.72)" transform="rotate(-18 34 24)" />
        {/* Cute face */}
        {happy ? (
          <>
            <path d="M32 39q3-3.5 6 0" fill="none" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M50 39q3-3.5 6 0" fill="none" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
          </>
        ) : blink ? (
          <>
            <line x1="32" y1="39" x2="38" y2="39" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="50" y1="39" x2="56" y2="39" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="35" cy="39" r="3.1" fill="#0f172a" />
            <circle cx="53" cy="39" r="3.1" fill="#0f172a" />
            <circle cx="36" cy="38" r="1.1" fill="#fff" />
            <circle cx="54" cy="38" r="1.1" fill="#fff" />
          </>
        )}
        <ellipse cx="29" cy="43" rx="3.4" ry="2" fill="#fda4af" opacity="0.7" />
        <ellipse cx="59" cy="43" rx="3.4" ry="2" fill="#fda4af" opacity="0.7" />
        <path d="M41 43q3 3 6 0" fill="none" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }

  if (kind === 'otter') {
    return (
      <svg viewBox="0 0 88 88" className="size-[76px] drop-shadow-[0_10px_18px_rgba(14,116,144,0.34)]" aria-hidden>
        {/* Ears */}
        <circle cx="22" cy="27" r="7" fill="#a16236" stroke="#fff" strokeWidth="1.5" />
        <circle cx="66" cy="27" r="7" fill="#a16236" stroke="#fff" strokeWidth="1.5" />
        {/* Body */}
        <ellipse cx="44" cy="54" rx="26" ry="24" fill="#b47143" stroke="rgba(255,255,255,0.85)" strokeWidth="1.8" />
        <ellipse cx="44" cy="59" rx="18" ry="16" fill="#f5e6d3" />
        {/* Head */}
        <ellipse cx="44" cy="36" rx="23" ry="19" fill="#c27d4d" stroke="rgba(255,255,255,0.85)" strokeWidth="1.6" />
        <ellipse cx="44" cy="41" rx="14" ry="10" fill="#faefe2" />
        {/* Eyes */}
        {happy ? (
          <>
            <path d="M32 34q3-3.5 6 0" fill="none" stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M50 34q3-3.5 6 0" fill="none" stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" />
          </>
        ) : blink ? (
          <>
            <line x1="32" y1="34" x2="38" y2="34" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="50" y1="34" x2="56" y2="34" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="35" cy="34" r="3" fill="#1e293b" />
            <circle cx="53" cy="34" r="3" fill="#1e293b" />
            <circle cx="36" cy="33" r="1.1" fill="#fff" />
            <circle cx="54" cy="33" r="1.1" fill="#fff" />
          </>
        )}
        <ellipse cx="44" cy="39" rx="3.4" ry="2.3" fill="#3b2214" />
        <path d="M40.5 43q3.5 3 7 0" fill="none" stroke="#3b2214" strokeWidth="1.8" strokeLinecap="round" />
        {/* Glowing ocean pearl held in paws */}
        <circle cx="44" cy="61" r="8" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="2" />
        <circle cx="41.5" cy="58.5" r="2.2" fill="#ffffff" />
        <ellipse cx="33" cy="59" rx="5" ry="3.5" fill="#a16236" />
        <ellipse cx="55" cy="59" rx="5" ry="3.5" fill="#a16236" />
      </svg>
    )
  }

  // Default: Bubble Whale (泡泡鲸 · 鲸宝)
  return (
    <svg viewBox="0 0 92 88" className="size-[78px] drop-shadow-[0_12px_20px_rgba(2,132,199,0.4)]" aria-hidden>
      <defs>
        <linearGradient id="pet-whale-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="55%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>
      {/* Cute water spout bubbles */}
      <circle cx="45" cy="14" r="4.5" fill="#e0f2fe" stroke="#ffffff" strokeWidth="1.5" />
      <circle cx="53" cy="9" r="3" fill="#bae6fd" stroke="#ffffff" strokeWidth="1.2" />
      <path d="M44 24c0-5-4-7-7-7m7 7c0-5 4-7 7-7" fill="none" stroke="#bae6fd" strokeWidth="2.4" strokeLinecap="round" />
      {/* Tail */}
      <path d="M68 50c9-2 15-8 16-14-3 1-7 4-9 8-1-4-4-8-9-9 2 6 0 11-2 15Z" fill="#0284c7" stroke="rgba(255,255,255,0.75)" strokeWidth="1.4" />
      {/* Round chubby body */}
      <path d="M12 52c0-18 13-30 31-30 17 0 30 11 30 27 0 14-12 22-30 22-19 0-31-7-31-19Z" fill="url(#pet-whale-body)" stroke="rgba(255,255,255,0.88)" strokeWidth="2" />
      {/* Soft cream belly */}
      <path d="M15 58c7 8 18 11 28 11 11 0 20-4 24-11-7 3-16 4-25 4-10 0-19-1-27-4Z" fill="#e0f2fe" />
      {/* Specular Apple glass shine */}
      <ellipse cx="32" cy="32" rx="11" ry="4.5" fill="rgba(255,255,255,0.42)" transform="rotate(-16 32 32)" />
      {/* Side fin */}
      <ellipse cx="48" cy="58" rx="7" ry="4" fill="#38bdf8" stroke="rgba(255,255,255,0.7)" strokeWidth="1.2" transform="rotate(18 48 58)" />
      {/* Eyes */}
      {happy ? (
        <>
          <path d="M23 47q3.5-4 7 0" fill="none" stroke="#082f49" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M39 47q3.5-4 7 0" fill="none" stroke="#082f49" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : blink ? (
        <>
          <line x1="23" y1="47" x2="30" y2="47" stroke="#082f49" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="39" y1="47" x2="46" y2="47" stroke="#082f49" strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="26.5" cy="47" r="3.3" fill="#082f49" />
          <circle cx="42.5" cy="47" r="3.3" fill="#082f49" />
          <circle cx="27.6" cy="45.8" r="1.2" fill="#ffffff" />
          <circle cx="43.6" cy="45.8" r="1.2" fill="#ffffff" />
        </>
      )}
      <ellipse cx="20" cy="52" rx="3.8" ry="2.2" fill="#fda4af" opacity="0.82" />
      <ellipse cx="49" cy="52" rx="3.8" ry="2.2" fill="#fda4af" opacity="0.82" />
      <path d="M31.5 52q3 3.2 6 0" fill="none" stroke="#082f49" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  )
}

export function OceanPet() {
  const { lang, openPublish, stats } = useApp()
  const [pet, setPet] = usePet()
  const [bubble, setBubble] = useState('')
  const [happy, setHappy] = useState(false)
  const [blink, setBlink] = useState(false)
  const [dockOpen, setDockOpen] = useState(false)
  const [particles, setParticles] = useState<{ id: number; ch: string; dx: number }[]>([])

  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null)
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1440
    const h = typeof window !== 'undefined' ? window.innerHeight : 900
    return {
      x: pet.x >= 0 ? Math.min(Math.max(12, pet.x), w - 104) : w - 118,
      y: pet.y >= 0 ? Math.min(Math.max(60, pet.y), h - 120) : h - 134,
    }
  })

  // Keep pet inside viewport on resize
  useEffect(() => {
    const onResize = () => {
      setPos((p) => ({
        x: Math.min(Math.max(12, p.x), window.innerWidth - 104),
        y: Math.min(Math.max(60, p.y), window.innerHeight - 120),
      }))
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // Natural idle eye blink every ~4s
  useEffect(() => {
    if (!pet.enabled || pet.minimized) return
    const timer = setInterval(() => {
      setBlink(true)
      setTimeout(() => setBlink(false), 160)
    }, 4200)
    return () => clearInterval(timer)
  }, [pet.enabled, pet.minimized])

  if (!pet.enabled) return null

  const dict = LINES[lang] ?? LINES.zh
  const say = (msg: string) => {
    setBubble(msg)
    setTimeout(() => setBubble((cur) => (cur === msg ? '' : cur)), 4600)
  }
  const emitParticles = (ch: string) => {
    const now = Date.now()
    const batch = [-16, 2, 18].map((dx, i) => ({ id: now + i, ch, dx }))
    setParticles((prev) => [...prev.slice(-6), ...batch])
    setTimeout(() => setParticles((prev) => prev.filter((p) => !batch.some((b) => b.id === p.id))), 950)
  }

  const triggerPet = () => {
    setHappy(true)
    setTimeout(() => setHappy(false), 900)
    emitParticles('🫧')
    const pool = [...dict.pet]
    if (stats && lang === 'zh') pool.push(`目前 Cogrel 已有 ${stats.total} 篇作品、${stats.likes} 次真实点赞啦！`)
    say(pool[Math.floor(Math.random() * pool.length)])
  }

  const feedPet = () => {
    setHappy(true)
    setTimeout(() => setHappy(false), 1100)
    setPet({ ...pet, mood: Math.min(100, (pet.mood || 80) + 5) })
    emitParticles('💙')
    say(dict.feed[Math.floor(Math.random() * dict.feed.length)])
  }

  const giveIdea = () => {
    setHappy(true)
    setTimeout(() => setHappy(false), 700)
    emitParticles('✨')
    say(dict.idea[Math.floor(Math.random() * dict.idea.length)])
  }

  const switchKind = () => {
    const next = PET_META[pet.kind].next
    setPet({ ...pet, kind: next })
    emitParticles('🌊')
    say(`切换成功！我是你的海洋伙伴「${PET_META[next].name}」～`)
  }

  if (pet.minimized) {
    return createPortal(
      <button
        type="button"
        onClick={() => setPet({ ...pet, minimized: false })}
        title="唤出海洋桌宠"
        aria-label="唤出海洋桌宠"
        style={{ position: 'fixed', right: 18, bottom: 18, zIndex: 80 }}
        className="press glass grid size-11 place-items-center rounded-full text-[20px] shadow-lg hover:scale-105"
      >
        {pet.kind === 'jelly' ? '🪼' : pet.kind === 'otter' ? '🦦' : '🐳'}
      </button>,
      document.body,
    )
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button[data-pet-action]')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y, moved: false }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current
    if (!d) return
    const dx = e.clientX - d.startX
    const dy = e.clientY - d.startY
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) d.moved = true
    if (!d.moved) return
    const nx = Math.min(Math.max(12, d.origX + dx), window.innerWidth - 104)
    const ny = Math.min(Math.max(56, d.origY + dy), window.innerHeight - 116)
    setPos({ x: nx, y: ny })
  }
  const onPointerUp = (e: React.PointerEvent) => {
    const d = dragRef.current
    if (!d) return
    try { e.currentTarget.releasePointerCapture(e.pointerId) } catch {}
    dragRef.current = null
    if (d.moved) {
      setPet({ ...pet, x: Math.round(pos.x), y: Math.round(pos.y) })
    } else {
      triggerPet()
      setDockOpen((v) => !v)
    }
  }

  return createPortal(
    <div
      style={{ position: 'fixed', left: pos.x, top: pos.y, zIndex: 80, touchAction: 'none' }}
      onMouseEnter={() => setDockOpen(true)}
      onMouseLeave={() => setDockOpen(false)}
      className="select-none"
    >
      {/* Speech Bubble */}
      <AnimatePresence>
        {bubble && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            style={{
              background: 'rgba(255, 255, 255, 0.92)',
              backdropFilter: 'blur(18px)',
              color: '#0b1f33',
              textShadow: 'none',
            }}
            className="pointer-events-none absolute bottom-[92px] right-0 w-[228px] rounded-2xl border border-white/90 px-3.5 py-2.5 text-[12.5px] font-medium leading-relaxed shadow-[0_14px_30px_-10px_rgba(11,31,51,0.28)]"
          >
            {bubble}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Happy Particles */}
      {particles.map((p) => (
        <span
          key={p.id}
          style={{ left: 36 + p.dx, top: 4, animation: 'pet-float-up 0.9s ease-out forwards' }}
          className="pointer-events-none absolute text-[15px]"
        >
          {p.ch}
        </span>
      ))}

      {/* Pet Character (Draggable + Pettable) */}
      <motion.div
        role="button"
        tabIndex={0}
        aria-label={`Cogrel 海洋桌宠 ${PET_META[pet.kind].name}，点击互动或拖动移动`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); triggerPet() } }}
        animate={happy ? { scale: [1, 1.14, 0.96, 1] } : { scale: 1 }}
        transition={{ duration: 0.45 }}
        className="relative flex cursor-grab flex-col items-center active:cursor-grabbing"
      >
        <div style={{ animation: 'pet-bob 3.6s ease-in-out infinite' }}>
          <PetSvg kind={pet.kind} happy={happy} blink={blink} />
        </div>
        <span
          style={{ background: 'rgba(255,255,255,0.78)', color: '#0b1f33', textShadow: 'none' }}
          className="-mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold shadow-sm ring-1 ring-white/80 backdrop-blur"
        >
          {PET_META[pet.kind].name}
          <Heart className="size-2.5 fill-coral text-coral" />
          <span className="tabular-nums">{pet.mood}</span>
        </span>
      </motion.div>

      {/* Mini Liquid Glass Action Dock */}
      <AnimatePresence>
        {dockOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.94 }}
            transition={{ duration: 0.16 }}
            style={{ background: 'rgba(255, 255, 255, 0.88)', backdropFilter: 'blur(18px)', color: '#0b1f33' }}
            className="mt-1.5 flex items-center justify-center gap-1 rounded-full border border-white/90 p-1 shadow-[0_10px_24px_-8px_rgba(11,31,51,0.28)]"
          >
            <button data-pet-action type="button" onClick={feedPet} title="喂食小珍珠" aria-label="喂食小珍珠" className="press grid size-7 place-items-center rounded-full text-east hover:bg-sky-500/12">
              <Fish className="size-3.5" />
            </button>
            <button data-pet-action type="button" onClick={giveIdea} title="给个写作灵感" aria-label="给个写作灵感" className="press grid size-7 place-items-center rounded-full text-amber-500 hover:bg-amber-500/12">
              <Sparkles className="size-3.5" />
            </button>
            <button data-pet-action type="button" onClick={() => openPublish()} title="去发布作品" aria-label="去发布作品" className="press grid size-7 place-items-center rounded-full text-jade hover:bg-teal-500/12">
              <PenLine className="size-3.5" />
            </button>
            <button data-pet-action type="button" onClick={switchKind} title="切换海洋桌宠" aria-label="切换海洋桌宠" className="press grid size-7 place-items-center rounded-full text-indigo-500 hover:bg-indigo-500/12">
              <RefreshCw className="size-3.5" />
            </button>
            <button data-pet-action type="button" onClick={() => setPet({ ...pet, minimized: true })} title="收起桌宠" aria-label="收起桌宠" className="press grid size-7 place-items-center rounded-full text-mute hover:bg-black/8">
              <Minimize2 className="size-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>,
    document.body,
  )
}
