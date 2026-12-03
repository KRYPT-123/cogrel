import { useEffect, useState } from 'react'
import { X, Mail, Loader2, Send, ShieldCheck } from 'lucide-react'
import { TYPES, type CategoryId, type PostType } from '../lib/constants'
import type { Draft } from '../lib/ctx'
import { usePublish, type DraftErrors } from '../lib/publish'
import { cn, useProfile } from '../lib/store'
import { CategoryPicker, CoverPicker, TagList } from './Editor'
import { Field, inputCls } from './Profile'
import { ModalShell } from './ModalShell'

type Props = {
  open: boolean
  initial: Partial<Draft> | null
  onClose: () => void
}

export function PublishModal({ open, initial, onClose }: Props) {
  const [profile, setProfile] = useProfile()
  const { publish, busy } = usePublish()

  const [type, setType] = useState<PostType>('article')
  const [category, setCategory] = useState<CategoryId | ''>('')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [cover, setCover] = useState<File | null>(null)

  const [authorName, setAuthorName] = useState(profile.name)
  const [authorEmail, setAuthorEmail] = useState(profile.email)
  const [authorBio, setAuthorBio] = useState(profile.bio)
  const [errors, setErrors] = useState<DraftErrors>({})

  useEffect(() => {
    if (!open) return
    setType(initial?.type ?? 'article')
    setCategory(initial?.category || 'culture')
    setTitle(initial?.title ?? '')
    setContent(initial?.content ?? '')
    setTags(initial?.tags ?? [])
    setCover(initial?.cover ?? null)
    setAuthorName(profile.name)
    setAuthorEmail(profile.email)
    setAuthorBio(profile.bio)
    setErrors({})
  }, [open, initial]) // eslint-disable-line react-hooks/exhaustive-deps

  const addTag = () => {
    const t = tagInput.trim().replace(/^#/, '').slice(0, 12)
    if (t && !tags.includes(t) && tags.length < 5) setTags([...tags, t])
    setTagInput('')
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const nextProfile = {
      name: authorName.trim(),
      email: authorEmail.trim().toLowerCase(),
      bio: authorBio.trim(),
    }
    const res = await publish({ title, content, category, type, tags, cover }, nextProfile)
    if (res.ok) {
      setProfile(nextProfile)
      onClose()
    } else if (res.fields) {
      setErrors(res.fields)
    }
  }

  return (
    <ModalShell open={open} onClose={onClose} maxWidthClass="max-w-[700px]" ariaLabel="发布知识作品">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-black/[0.06] px-6 py-4">
        <div>
          <h2 className="text-[18px] font-bold text-ink">发布知识作品</h2>
          <p className="mt-0.5 text-[12.5px] text-mute">
            公开发布到 Cogrel 作品集广场，留下邮箱方便读者向你投稿交流。
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="关闭" className="press grid size-8 place-items-center rounded-full text-mute hover:bg-black/[0.06] hover:text-ink">
          <X className="size-4" />
        </button>
      </div>

          {/* Scrollable Body */}
          <form onSubmit={submit} className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-6 py-5">
            {/* Content Type Pills */}
            <div>
              <span className="mb-1.5 block text-[12.5px] font-medium text-ink-2">内容形式</span>
              <div className="flex flex-wrap gap-1.5">
                {TYPES.map((t) => {
                  const active = type === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setType(t.id)}
                      className={cn(
                        'press inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium',
                        active ? 'bg-ink text-white shadow-sm' : 'bg-white/70 text-ink-2 ring-1 ring-black/[0.06] hover:bg-white',
                      )}
                    >
                      <t.icon className="size-3.5" aria-hidden /> {t.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Title + Category */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Field label="标题" error={errors.title} hint={`${title.trim().length}/80`}>
                  <input
                    value={title}
                    onChange={(e) => { setTitle(e.target.value); setErrors((x) => ({ ...x, title: undefined })) }}
                    maxLength={80}
                    placeholder="用一句话概括你的核心知识或观点"
                    className={inputCls(Boolean(errors.title))}
                  />
                </Field>
              </div>
              <div>
                <span className="mb-1.5 block text-[12.5px] font-medium text-ink-2">话题分类</span>
                <CategoryPicker
                  size="md"
                  value={category}
                  onChange={(v) => { setCategory(v); setErrors((x) => ({ ...x, category: undefined })) }}
                  invalid={Boolean(errors.category)}
                />
                {errors.category && <span role="alert" className="mt-1 block text-[12px] font-medium text-[#dc2626]">{errors.category}</span>}
              </div>
            </div>

            {/* Body Content */}
            <Field label="正文内容" error={errors.content} hint={`至少 5 字，当前 ${content.trim().length} 字`}>
              <textarea
                value={content}
                onChange={(e) => { setContent(e.target.value); setErrors((x) => ({ ...x, content: undefined })) }}
                rows={6}
                maxLength={20000}
                placeholder="分享你的经验、案例、方法论、避坑清单或想讨论的问题……支持自然分段换行。"
                className={cn(
                  'w-full rounded-xl border bg-white/85 p-3 text-[14px] leading-relaxed text-ink outline-none transition-[border-color,box-shadow] placeholder:text-mute/70 focus:border-east/60 focus:shadow-[0_0_0_4px_rgba(2,132,199,0.12)]',
                  errors.content ? 'border-[#dc2626] ring-2 ring-[#dc2626]/15' : 'border-sky-900/12',
                )}
              />
            </Field>

            {/* Cover & Tags */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <span className="mb-1.5 block text-[12.5px] font-medium text-ink-2">封面配图（选填）</span>
                <CoverPicker file={cover} onChange={setCover} large className="h-[108px] w-full" />
                {errors.cover && <span role="alert" className="mt-1 block text-[12px] text-east">{errors.cover}</span>}
              </div>
              <div>
                <Field label="标签（选填）" hint="回车添加，最多 5 个">
                  <div className="flex gap-1.5">
                    <input
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      maxLength={13}
                      disabled={tags.length >= 5}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',' || e.key === '，') { e.preventDefault(); addTag() } }}
                      placeholder="例如：跨境合规、留学、茶文化"
                      className={inputCls(false)}
                    />
                    <button type="button" onClick={addTag} disabled={!tagInput.trim() || tags.length >= 5}
                      className="press shrink-0 rounded-xl bg-white/80 px-3 text-[13px] font-medium text-ink-2 ring-1 ring-black/[0.08] hover:bg-white disabled:opacity-40">
                      添加
                    </button>
                  </div>
                </Field>
                <TagList tags={tags} onRemove={(t) => setTags(tags.filter((x) => x !== t))} />
              </div>
            </div>

            {/* Author Contact Card (Email prominently required) */}
            <div className="rounded-2xl border border-west/15 bg-gradient-to-br from-white/85 to-[#edf2ff]/65 p-4">
              <div className="mb-3 flex items-start gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-west/10 text-west">
                  <Mail className="size-4" aria-hidden />
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-ink">作者信息与收稿邮箱（必填）</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-mute">
                    邮箱将展示在作品详情页的「向作者投稿 / 联系作者」卡片中，读者点击即可直接发邮件到你的信箱。
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="作者署名" error={errors.authorName}>
                  <input
                    value={authorName}
                    maxLength={30}
                    onChange={(e) => { setAuthorName(e.target.value); setErrors((x) => ({ ...x, authorName: undefined })) }}
                    placeholder="例如：林知微"
                    className={inputCls(Boolean(errors.authorName))}
                  />
                </Field>
                <Field label="联系邮箱（用于接收投稿）" error={errors.authorEmail}>
                  <input
                    type="email"
                    inputMode="email"
                    maxLength={120}
                    value={authorEmail}
                    onChange={(e) => { setAuthorEmail(e.target.value); setErrors((x) => ({ ...x, authorEmail: undefined })) }}
                    placeholder="yourname@email.com"
                    className={inputCls(Boolean(errors.authorEmail))}
                  />
                </Field>
              </div>
              <div className="mt-3">
                <Field label="一句话简介（选填）">
                  <input
                    value={authorBio}
                    maxLength={80}
                    onChange={(e) => setAuthorBio(e.target.value)}
                    placeholder="例如：跨境合规顾问，欢迎同行来信交流"
                    className={inputCls(false)}
                  />
                </Field>
              </div>
            </div>

            {/* Inline Error Summary right above submit button so nothing is missed */}
            {Object.values(errors).some(Boolean) && (
              <div role="alert" className="rounded-xl border border-[#dc2626]/25 bg-[#fef2f2] px-3.5 py-2.5 text-[12.5px] font-medium text-[#b91c1c]">
                请补充后再发布：{Object.values(errors).filter(Boolean).join(' · ')}
              </div>
            )}

            {/* Submit Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-4">
              <span className="flex items-center gap-1.5 text-[12px] text-mute">
                <ShieldCheck className="size-4 text-jade" aria-hidden />
                发布后将公开展示在广场，可在「我的发布」随时管理
              </span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={onClose} className="press h-10 rounded-full px-4 text-[13.5px] font-medium text-ink-2 hover:bg-black/[0.05]">
                  取消
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="press brand-gradient inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-[13.5px] font-semibold text-white shadow-[0_8px_20px_-6px_rgb(217_72_43/0.65)] hover:brightness-105 disabled:opacity-60"
                >
                  {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                  公开发布
                </button>
              </div>
            </div>
          </form>
    </ModalShell>
  )
}
