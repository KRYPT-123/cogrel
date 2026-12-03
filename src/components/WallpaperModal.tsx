import { useRef } from 'react'
import { X, Upload, Check, RotateCcw, Waves, Type, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { WALLPAPER_PRESETS } from '../lib/constants'
import { useApp } from '../lib/ctx'
import { DEFAULT_TEXT_COLORS, usePet, useTextColors, useWallpaper, type PetKind } from '../lib/store'
import { ModalShell } from './ModalShell'

const TEXT_PRESETS = [
  { id: 'ocean-ink', name: '深海墨蓝', primary: '#0b1f33', secondary: '#486888', shadow: false },
  { id: 'pearl-white', name: '极光纯白（深色壁纸推荐）', primary: '#ffffff', secondary: '#dbeefe', shadow: true },
  { id: 'night-gold', name: '暖金奶油', primary: '#fff8e7', secondary: '#f3d9a4', shadow: true },
  { id: 'sakura-ink', name: '樱墨浅紫', primary: '#2d1b3d', secondary: '#6b4c7a', shadow: false },
  { id: 'jade-slate', name: '青瓷深翠', primary: '#0d3b38', secondary: '#346e68', shadow: false },
]

const PET_OPTIONS: { id: PetKind; name: string; emoji: string; desc: string }[] = [
  { id: 'whale', name: '泡泡鲸 · 鲸宝', emoji: '🐳', desc: '爱吐泡泡的小蓝鲸' },
  { id: 'jelly', name: '星光水母 · 璃月', emoji: '🪼', desc: '漂浮发光的水晶水母' },
  { id: 'otter', name: '小海獭 · 贝贝', emoji: '🦦', desc: '怀抱珍珠贝壳的小海獭' },
]

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('读取图片失败'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('图片格式不支持'))
      img.onload = () => {
        const maxW = 1920
        const scale = Math.min(1, maxW / img.width)
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('画布初始化失败'))
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.82))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export function WallpaperModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, lang } = useApp()
  const [wp, setWp] = useWallpaper()
  const [tc, setTc] = useTextColors()
  const [pet, setPet] = usePet()
  const inputRef = useRef<HTMLInputElement>(null)

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (f.size > 12 * 1024 * 1024) {
      toast.error('图片超过 12MB，请选择小一点的图片')
      return
    }
    try {
      const dataUrl = await compressImageToDataUrl(f)
      setWp({ preset: 'custom', customUrl: dataUrl, veil: wp.veil })
      toast.success('自定义背景图已应用！')
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const resetAll = () => {
    setWp({ preset: 'azure-glass', customUrl: wp.customUrl, veil: 12 })
    setTc(DEFAULT_TEXT_COLORS)
    toast.success('已恢复默认蔚蓝外观与文字配色')
  }

  return (
    <ModalShell open={open} onClose={onClose} maxWidthClass="max-w-[680px]" ariaLabel={t.wallpaperModal.title}>
      <div className="flex items-center justify-between border-b border-sky-900/[0.08] px-6 py-4">
        <div className="flex items-center gap-2.5">
          <span className="brand-gradient grid size-9 place-items-center rounded-xl text-white shadow-md">
            <Waves className="size-4" />
          </span>
          <div>
            <h2 className="text-[17px] font-bold text-ink">外观定制 · 海洋壁纸 / 文字颜色 / 桌宠</h2>
            <p className="text-[12.5px] text-mute">自由搭配自定义背景、主文字与次文字颜色以及你的海洋互动小桌宠。</p>
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="press grid size-8 place-items-center rounded-full text-mute hover:bg-sky-900/[0.06] hover:text-ink">
          <X className="size-4" />
        </button>
      </div>

      <div className="no-scrollbar space-y-5 overflow-y-auto p-6">
        {/* 1. Custom Primary & Secondary Text Colors */}
        <div className="rounded-2xl bg-sky-50/60 p-4 ring-1 ring-sky-900/[0.07]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[14px] font-bold text-ink">
              <Type className="size-4 text-east" /> 自定义文字颜色（主文字 / 次文字）
            </p>
            <button
              type="button"
              onClick={() => setTc(DEFAULT_TEXT_COLORS)}
              className="text-[12px] font-medium text-east hover:underline"
            >
              重置默认文字色
            </button>
          </div>

          {/* Color Pickers Row */}
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex items-center justify-between gap-3 rounded-xl bg-white/90 px-3.5 py-2.5 ring-1 ring-sky-900/[0.08]">
              <div>
                <span className="block text-[13px] font-semibold text-ink">主文字颜色</span>
                <span className="block font-mono text-[11.5px] uppercase text-mute">{tc.primary}</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="主文字颜色"
                  value={tc.primary}
                  onChange={(e) => setTc({ ...tc, primary: e.target.value })}
                  className="h-9 w-11 cursor-pointer rounded-lg border border-sky-900/15 bg-transparent p-0.5"
                />
              </div>
            </label>

            <label className="flex items-center justify-between gap-3 rounded-xl bg-white/90 px-3.5 py-2.5 ring-1 ring-sky-900/[0.08]">
              <div>
                <span className="block text-[13px] font-semibold text-ink">次文字颜色</span>
                <span className="block font-mono text-[11.5px] uppercase text-mute">{tc.secondary}</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="次文字颜色"
                  value={tc.secondary}
                  onChange={(e) => setTc({ ...tc, secondary: e.target.value })}
                  className="h-9 w-11 cursor-pointer rounded-lg border border-sky-900/15 bg-transparent p-0.5"
                />
              </div>
            </label>
          </div>

          {/* Quick Text Color Presets */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {TEXT_PRESETS.map((p) => {
              const active = tc.primary.toLowerCase() === p.primary.toLowerCase() && tc.secondary.toLowerCase() === p.secondary.toLowerCase()
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setTc({ primary: p.primary, secondary: p.secondary, shadow: p.shadow })}
                  className={`press inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium transition-all ${
                    active ? 'bg-ink text-white shadow-sm' : 'bg-white/90 text-ink-2 ring-1 ring-sky-900/10 hover:bg-white'
                  }`}
                >
                  <span className="flex items-center -space-x-1">
                    <span className="size-3.5 rounded-full ring-1 ring-black/15" style={{ background: p.primary }} />
                    <span className="size-3.5 rounded-full ring-1 ring-black/15" style={{ background: p.secondary }} />
                  </span>
                  <span>{p.name}</span>
                </button>
              )
            })}
          </div>

          {/* Live Preview + Text Shadow Switch */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gradient-to-r from-[#0ea5e9]/25 via-[#1e3a8a]/25 to-[#06b6d4]/25 px-3.5 py-2.5 ring-1 ring-sky-900/[0.08]">
            <div style={{ textShadow: tc.shadow ? '0 1px 8px rgba(0,0,0,0.35)' : 'none' }}>
              <span className="block text-[14px] font-bold" style={{ color: tc.primary }}>主文字预览：Cogrel 海洋知识发布中心</span>
              <span className="block text-[12px]" style={{ color: tc.secondary }}>次文字预览：东西方交流与跨境服务平台 · 实时生效</span>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] font-medium text-ink">
              <input
                type="checkbox"
                checked={tc.shadow}
                onChange={(e) => setTc({ ...tc, shadow: e.target.checked })}
                className="size-4 accent-east"
              />
              文字清晰阴影
            </label>
          </div>
        </div>

        {/* 2. Interactive Ocean Desktop Pet Controls */}
        <div className="rounded-2xl bg-sky-50/60 p-4 ring-1 ring-sky-900/[0.07]">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[14px] font-bold text-ink">
              <Sparkles className="size-4 text-east" /> 海洋互动桌宠（可拖拽、摸头、喂食）
            </p>
            <button
              type="button"
              onClick={() => setPet({ ...pet, enabled: !pet.enabled, minimized: false })}
              className={`press h-7 rounded-full px-3 text-[12px] font-semibold transition-colors ${
                pet.enabled ? 'bg-east text-white' : 'bg-white text-mute ring-1 ring-sky-900/10'
              }`}
            >
              {pet.enabled ? '已开启' : '已关闭'}
            </button>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {PET_OPTIONS.map((item) => {
              const active = pet.kind === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPet({ ...pet, enabled: true, minimized: false, kind: item.id })}
                  className={`press flex items-center gap-2.5 rounded-xl p-2.5 text-left transition-all ${
                    active ? 'bg-white ring-2 ring-east shadow-sm' : 'bg-white/75 ring-1 ring-sky-900/[0.07] hover:bg-white'
                  }`}
                >
                  <span className="text-[24px] leading-none">{item.emoji}</span>
                  <div className="min-w-0">
                    <span className="block truncate text-[12.5px] font-semibold text-ink">{item.name}</span>
                    <span className="block truncate text-[11px] text-mute">{item.desc}</span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* 3. Preset Ocean Wallpapers */}
        <div>
          <p className="mb-2.5 text-[13px] font-semibold text-ink-2">{t.wallpaperModal.presets}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {WALLPAPER_PRESETS.map((p) => {
              const active = wp.preset === p.id
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setWp({ ...wp, preset: p.id })}
                  className={`press group relative h-[86px] overflow-hidden rounded-2xl border text-left transition-all ${
                    active ? 'border-east ring-2 ring-east/40 shadow-md' : 'border-sky-900/10 hover:border-east/50'
                  }`}
                >
                  <div className="absolute inset-0 transition-transform duration-500 group-hover:scale-105" style={{ background: p.preview }} />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#092038]/75 via-[#092038]/30 to-transparent px-3 pb-2 pt-4">
                    <span className="block truncate text-[12px] font-semibold text-white">
                      {lang === 'zh' ? p.name : p.nameEn}
                    </span>
                  </div>
                  {active && (
                    <span className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-east text-white shadow">
                      <Check className="size-3" />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* 4. Custom Wallpaper Upload + Veil Slider */}
        <div className="rounded-2xl border border-dashed border-sky-700/25 bg-sky-50/50 p-4">
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onFile} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {wp.customUrl ? (
                <img src={wp.customUrl} alt="Custom wallpaper" className="size-11 rounded-xl object-cover ring-2 ring-white shadow" />
              ) : (
                <span className="grid size-11 place-items-center rounded-xl bg-white/80 text-east shadow-sm">
                  <Upload className="size-5" />
                </span>
              )}
              <div>
                <p className="text-[13.5px] font-semibold text-ink">{t.wallpaperModal.upload}</p>
                <p className="text-[11.5px] text-mute">{t.wallpaperModal.uploadHint}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {wp.customUrl && wp.preset !== 'custom' && (
                <button type="button" onClick={() => setWp({ ...wp, preset: 'custom' })} className="press h-8.5 rounded-full bg-white px-3 text-[12px] font-medium text-east ring-1 ring-east/20">
                  使用已传壁纸
                </button>
              )}
              <button type="button" onClick={() => inputRef.current?.click()} className="press brand-gradient h-8.5 rounded-full px-3.5 text-[12px] font-semibold text-white shadow">
                选择本地图片
              </button>
            </div>
          </div>

          <div className="mt-3.5 border-t border-sky-900/[0.08] pt-3">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="font-medium text-ink-2">{t.wallpaperModal.dimLabel}（0% 为完全清晰）</span>
              <span className="font-semibold tabular-nums text-east">{wp.veil}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={60}
              value={wp.veil}
              onChange={(e) => setWp({ ...wp, veil: Number(e.target.value) })}
              className="mt-2 w-full accent-east"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={resetAll}
            className="press inline-flex items-center gap-1.5 text-[12.5px] font-medium text-mute hover:text-ink"
          >
            <RotateCcw className="size-3.5" /> {t.wallpaperModal.reset}
          </button>
          <button type="button" onClick={onClose} className="press h-9 rounded-full bg-ink px-5 text-[13px] font-semibold text-white">
            完成
          </button>
        </div>
      </div>
    </ModalShell>
  )
}
