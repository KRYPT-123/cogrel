import { useEffect, useMemo, useRef, useState } from 'react'
import { DropdownMenu, Popover } from 'radix-ui'
import { ChevronDown, Hash, ImagePlus, Check, X, LayoutGrid } from 'lucide-react'
import { CATEGORIES, catOf, type CategoryId } from '../lib/constants'
import { cn } from '../lib/store'

const menuCls = 'glass z-50 min-w-[220px] origin-[var(--radix-dropdown-menu-content-transform-origin)] rounded-2xl p-1.5 data-[state=open]:animate-[pop_160ms_var(--ease-out-soft)]'

export function CategoryPicker({ value, onChange, invalid, size = 'sm' }: { value: CategoryId | ''; onChange: (v: CategoryId) => void; invalid?: boolean; size?: 'sm' | 'md' }) {
  const cur = value ? catOf(value) : null
  const Icon = cur?.icon ?? LayoutGrid
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <button type="button" className={cn(
          'press flex items-center gap-1.5 rounded-lg text-[12.5px] hover:bg-black/[0.05] data-[state=open]:bg-black/[0.05]',
          size === 'sm' ? 'h-8 px-2.5' : 'h-10 w-full rounded-xl border border-black/[0.08] bg-white/80 px-3 text-[14px]',
          invalid ? 'text-east' : 'text-ink-2',
          invalid && size === 'md' && 'border-east/60',
        )}>
          <Icon className="size-3.5 shrink-0" style={cur ? { color: cur.tint } : undefined} aria-hidden />
          <span className={cn(size === 'md' && 'flex-1 text-left', !cur && size === 'md' && 'text-mute/80')}>{cur ? cur.label : '选择话题分类'}</span>
          <ChevronDown className="size-3.5 opacity-60" aria-hidden />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content sideOffset={8} align="start" collisionPadding={12} className={cn(menuCls, 'z-[10050]')}>
          {CATEGORIES.map((c) => (
            <DropdownMenu.Item key={c.id} onSelect={() => onChange(c.id)}
              className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] text-ink-2 outline-none data-[highlighted]:bg-white data-[highlighted]:text-ink">
              <span className="grid size-7 place-items-center rounded-lg" style={{ background: `${c.tint}14`, color: c.tint }}><c.icon className="size-4" aria-hidden /></span>
              <span className="flex-1">
                <span className="block font-medium">{c.label}</span>
                <span className="block text-[11.5px] text-mute">{c.desc}</span>
              </span>
              {value === c.id && <Check className="size-4 text-east" aria-hidden />}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

export function TagsPicker({ tags, onChange }: { tags: string[]; onChange: (t: string[]) => void }) {
  const [v, setV] = useState('')
  const add = () => {
    const t = v.trim().replace(/^#/, '').slice(0, 12)
    if (t && !tags.includes(t) && tags.length < 5) onChange([...tags, t])
    setV('')
  }
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button type="button" className="press flex h-8 items-center gap-1 rounded-lg px-2.5 text-[12.5px] text-ink-2 hover:bg-black/[0.05] data-[state=open]:bg-black/[0.05]">
          <Hash className="size-3.5" aria-hidden />{tags.length ? `${tags.length} 个标签` : '标签'}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content sideOffset={8} align="start" collisionPadding={12} className="glass z-[10050] w-[280px] rounded-2xl p-3 data-[state=open]:animate-[pop_160ms_var(--ease-out-soft)]">
          <p className="mb-2 text-[12.5px] font-medium text-ink-2">添加标签 <span className="font-normal text-mute">（最多 5 个，回车确认）</span></p>
          <input value={v} onChange={(e) => setV(e.target.value)} maxLength={13}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',' || e.key === '，') { e.preventDefault(); add() } }}
            placeholder="例如：留学、合规、春节" disabled={tags.length >= 5}
            className="h-9 w-full rounded-xl border border-black/[0.08] bg-white/80 px-3 text-[13.5px] outline-none focus:border-west/50" />
          <TagList tags={tags} onRemove={(t) => onChange(tags.filter((x) => x !== t))} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

export function TagList({ tags, onRemove }: { tags: string[]; onRemove: (t: string) => void }) {
  if (!tags.length) return null
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {tags.map((t) => (
        <span key={t} className="inline-flex items-center gap-1 rounded-full bg-west/[0.08] py-0.5 pl-2 pr-1 text-[12px] text-west">
          #{t}
          <button type="button" onClick={() => onRemove(t)} aria-label={`移除标签 ${t}`} className="grid size-4 place-items-center rounded-full hover:bg-west/15"><X className="size-3" /></button>
        </span>
      ))}
    </div>
  )
}

export function useObjectUrl(file: File | null) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  return url
}

export function CoverPicker({ file, onChange, className, large }: { file: File | null; onChange: (f: File | null) => void; className?: string; large?: boolean }) {
  const ref = useRef<HTMLInputElement>(null)
  const url = useObjectUrl(file)
  return (
    <div className={cn('group relative shrink-0', className)}>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" tabIndex={-1}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onChange(f); e.target.value = '' }} />
      {url ? (
        <div className="relative h-full w-full overflow-hidden rounded-xl ring-1 ring-black/[0.06]">
          <img src={url} alt="封面预览" className="h-full w-full object-cover" />
          <button type="button" onClick={() => onChange(null)} aria-label="移除封面"
            className="press absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/70">
            <X className="size-3.5" />
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => ref.current?.click()} aria-label="上传封面"
          className="press flex h-full w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-ink/20 bg-white/22 text-ink-2 backdrop-blur-sm hover:border-east/60 hover:bg-white/40 hover:text-east">
          <ImagePlus className={large ? 'size-6' : 'size-5'} strokeWidth={1.7} aria-hidden />
          <span className="text-[11px]">{large ? '上传封面（选填，≤8MB）' : '封面'}</span>
        </button>
      )}
    </div>
  )
}
