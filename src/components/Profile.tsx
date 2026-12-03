import { useState } from 'react'
import { Popover } from 'radix-ui'
import { Check, Mail, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { cn, EMAIL_RE, useProfile } from '../lib/store'

export function Avatar({ name, size = 28, className }: { name: string; size?: number; className?: string }) {
  const ch = (name || '?').trim().charAt(0).toUpperCase()
  let h = 0
  for (const c of name || '?') h = (h * 31 + c.charCodeAt(0)) % 360
  return (
    <span
      className={cn('grid shrink-0 place-items-center rounded-full font-semibold text-white ring-2 ring-white', className)}
      style={{ width: size, height: size, fontSize: size * 0.42, background: `linear-gradient(135deg, hsl(${h} 62% 58%), hsl(${(h + 40) % 360} 58% 46%))` }}
      aria-hidden
    >
      {ch}
    </span>
  )
}

export function ProfileForm({ onDone }: { onDone?: () => void }) {
  const [profile, setProfile] = useProfile()
  const [p, setP] = useState(profile)
  const [touched, setTouched] = useState(false)
  const emailBad = touched && !EMAIL_RE.test(p.email.trim())
  const nameBad = touched && !p.name.trim()
  const save = () => {
    setTouched(true)
    if (!p.name.trim() || !EMAIL_RE.test(p.email.trim())) return
    setProfile({ name: p.name.trim(), email: p.email.trim().toLowerCase(), bio: p.bio.trim() })
    toast.success('署名与邮箱已保存', { description: '发布时会自动附在作品上，读者可通过邮箱向你投稿' })
    onDone?.()
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); save() }} className="space-y-3">
      <div>
        <p className="text-[15px] font-semibold text-ink">作者署名与联系邮箱</p>
        <p className="mt-0.5 text-[12.5px] leading-relaxed text-mute">邮箱会公开展示在你的作品上，方便读者投稿与交流。只保存在本机浏览器。</p>
      </div>
      <Field label="署名" error={nameBad ? '请填写署名' : ''}>
        <input value={p.name} maxLength={30} onChange={(e) => setP({ ...p, name: e.target.value })} placeholder="例如：林知微" className={inputCls(nameBad)} autoComplete="nickname" />
      </Field>
      <Field label="联系邮箱" error={emailBad ? '请填写可以正常收信的邮箱' : ''}>
        <input value={p.email} maxLength={120} type="email" inputMode="email" onChange={(e) => setP({ ...p, email: e.target.value })} placeholder="you@example.com" className={inputCls(emailBad)} autoComplete="email" />
      </Field>
      <Field label="一句话介绍（选填）">
        <input value={p.bio} maxLength={80} onChange={(e) => setP({ ...p, bio: e.target.value })} placeholder="例如：跨境合规顾问 / 旅居伦敦八年" className={inputCls(false)} />
      </Field>
      <button type="submit" className="press flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-ink text-[13.5px] font-semibold text-white hover:bg-ink/90">
        <Check className="size-4" aria-hidden /> 保存
      </button>
    </form>
  )
}

export const inputCls = (bad: boolean) =>
  cn(
    'h-10 w-full rounded-xl border bg-white/85 px-3 text-[14px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-mute/70',
    'focus:border-east/60 focus:shadow-[0_0_0_4px_rgba(2,132,199,0.12)]',
    bad ? 'border-[#dc2626] ring-2 ring-[#dc2626]/15' : 'border-sky-900/12',
  )

export function Field({ label, error, children, hint }: { label: string; error?: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between text-[12.5px] font-medium text-ink-2">
        {label}
        {hint && <span className="font-normal text-mute">{hint}</span>}
      </span>
      {children}
      {error && <span role="alert" className="mt-1 block text-[12px] font-medium text-[#dc2626]">{error}</span>}
    </label>
  )
}

export function ProfileChip({ variant = 'top' }: { variant?: 'top' | 'composer' }) {
  const [profile] = useProfile()
  const [open, setOpen] = useState(false)
  const ok = profile.name && EMAIL_RE.test(profile.email)
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        {variant === 'top' ? (
          <button className="press glass-soft flex h-9 items-center gap-2 rounded-full pl-1 pr-3 text-[13px] font-medium text-ink hover:bg-white/55" aria-label="设置署名与邮箱">
            {ok ? <Avatar name={profile.name} size={28} /> : <span className="grid size-7 place-items-center rounded-full bg-black/[0.05]"><UserRound className="size-4 text-mute" /></span>}
            <span className="max-w-[110px] truncate">{ok ? profile.name : '设置署名'}</span>
          </button>
        ) : (
          <button className={cn('press flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] hover:bg-black/[0.05]', ok ? 'text-ink-2' : 'text-east')}>
            <Mail className="size-3.5" aria-hidden />
            <span className="max-w-[160px] truncate">{ok ? profile.email : '署名与邮箱'}</span>
          </button>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content sideOffset={10} align={variant === 'top' ? 'end' : 'start'} collisionPadding={12}
          className="glass z-50 w-[320px] origin-[var(--radix-popover-content-transform-origin)] rounded-2xl p-4 data-[state=open]:animate-[pop_180ms_var(--ease-out-soft)]">
          <ProfileForm onDone={() => setOpen(false)} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
