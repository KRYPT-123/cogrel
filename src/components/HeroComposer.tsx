import { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowUp, Maximize2, Sparkles, Loader2 } from 'lucide-react'
import { PROMPTS, TYPES, type CategoryId, type PostType } from '../lib/constants'
import { useApp } from '../lib/ctx'
import { usePublish, type DraftErrors } from '../lib/publish'
import { cn, EMAIL_RE, useProfile } from '../lib/store'
import { CategoryPicker, CoverPicker, TagList, TagsPicker } from './Editor'
import { ProfileChip } from './Profile'

export function HeroComposer() {
  const { openPublish, t } = useApp()
  const [profile] = useProfile()
  const { publish, busy } = usePublish()

  const [type, setType] = useState<PostType>('article')
  const [category, setCategory] = useState<CategoryId | ''>('')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [cover, setCover] = useState<File | null>(null)
  const [errors, setErrors] = useState<DraftErrors>({})

  const profileOk = Boolean(profile.name.trim() && EMAIL_RE.test(profile.email.trim()))
  const canQuickSubmit = title.trim().length >= 2 && content.trim().length >= 5 && Boolean(category)

  const expandToModal = () => {
    openPublish({ title, content, category, type, tags, cover })
  }

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!profileOk || !category || title.trim().length < 2 || content.trim().length < 5) {
      openPublish({ title, content, category, type, tags, cover })
      return
    }
    const res = await publish({ title, content, category, type, tags, cover }, profile)
    if (res.ok) {
      setTitle('')
      setContent('')
      setCategory('')
      setTags([])
      setCover(null)
      setErrors({})
    } else if (res.fields) {
      setErrors(res.fields)
    }
  }

  const applyPrompt = (p: (typeof PROMPTS)[number]) => {
    setType(p.type)
    setCategory(p.category)
    setTitle(p.title)
    setContent(p.body)
    setErrors({})
  }

  return (
    <section className="mx-auto max-w-[920px] pb-5 pt-2 sm:pt-4">
      {/* Main Headline */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="text-center"
      >
        <div className="mb-3 inline-flex max-w-full items-center gap-2 rounded-full bg-white/38 px-3.5 py-1 text-[12px] font-medium text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] ring-1 ring-white/60 backdrop-blur-md">
          <span className="size-1.5 shrink-0 rounded-full bg-east" />
          <span className="truncate">{t.hero.eyebrow}</span>
          <span className="hidden shrink-0 text-ink-2 sm:inline">· {t.hero.eyebrowSub}</span>
        </div>
        <h1 className="font-display text-[30px] font-bold tracking-tight text-ink sm:text-[40px] sm:leading-[1.18]">
          {t.hero.headline}
        </h1>
      </motion.div>

      {/* Content Type Segmented Pill Bar */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
        className="mt-5 flex justify-center"
      >
        <div
          role="tablist"
          aria-label="内容形式"
          className="glass-soft inline-flex max-w-full flex-wrap items-center justify-center gap-1 rounded-2xl p-1 sm:rounded-full"
        >
          {TYPES.map((item) => {
            const active = type === item.id
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setType(item.id)}
                className={cn(
                  'press relative flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition-colors',
                  active ? 'text-white' : 'text-ink-2 hover:text-ink',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="composer-type-pill"
                    transition={{ type: 'spring', bounce: 0, duration: 0.38 }}
                    className="absolute inset-0 rounded-full bg-[#0b1f33] shadow-[0_8px_18px_-6px_rgba(11,31,51,0.5)]"
                  />
                )}
                <Icon className="relative size-4" strokeWidth={1.9} aria-hidden />
                <span className="relative">{t.types[item.id].label}</span>
              </button>
            )
          })}
        </div>
      </motion.div>

      {/* Apple Liquid Glass Quick-Publish Composer Card */}
      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        className="glass group/card relative mt-5 rounded-[28px] p-4 transition-shadow duration-300 focus-within:shadow-[var(--shadow-lift)] sm:p-5"
      >
        <button
          type="button"
          onClick={expandToModal}
          title="展开完整发布编辑器"
          aria-label="展开完整发布编辑器"
          className="press absolute right-3.5 top-3.5 grid size-8 place-items-center rounded-xl text-mute hover:bg-sky-900/[0.06] hover:text-ink"
        >
          <Maximize2 className="size-4" />
        </button>

        <div className="flex flex-col gap-3.5 sm:flex-row">
          <CoverPicker
            file={cover}
            onChange={setCover}
            className="h-[88px] w-full sm:h-[106px] sm:w-[94px]"
          />

          <div className="min-w-0 flex-1 pr-7">
            <input
              value={title}
              onChange={(e) => { setTitle(e.target.value); setErrors((x) => ({ ...x, title: undefined })) }}
              maxLength={80}
              placeholder={t.types[type].hint}
              className="w-full bg-transparent text-[16.5px] font-semibold text-ink outline-none placeholder:font-normal placeholder:text-mute/75"
            />
            <textarea
              value={content}
              onChange={(e) => { setContent(e.target.value); setErrors((x) => ({ ...x, content: undefined })) }}
              rows={3}
              maxLength={20000}
              placeholder={t.hero.bodyPlaceholder}
              className="mt-2 w-full resize-none bg-transparent text-[14px] leading-relaxed text-ink-2 outline-none placeholder:text-mute/65"
            />
            <TagList tags={tags} onRemove={(tg) => setTags(tags.filter((x) => x !== tg))} />
            {(errors.title || errors.content) && (
              <p className="mt-1.5 text-[12px] text-coral">{errors.title || errors.content}</p>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-sky-900/[0.07] pt-3">
          <CategoryPicker
            value={category}
            onChange={(v) => { setCategory(v); setErrors((x) => ({ ...x, category: undefined })) }}
            invalid={Boolean(errors.category)}
          />
          <span className="hidden h-4 w-px bg-sky-900/10 sm:block" />
          <TagsPicker tags={tags} onChange={setTags} />
          <span className="hidden h-4 w-px bg-sky-900/10 sm:block" />
          <ProfileChip variant="composer" />

          <div className="ml-auto flex items-center gap-2.5">
            <span className="hidden text-[12px] tabular-nums text-mute md:inline">
              {content.trim().length > 0 ? t.hero.chars(content.trim().length) : t.hero.publicHint}
            </span>
            <button
              type="submit"
              disabled={busy}
              className={cn(
                'press flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-all',
                canQuickSubmit && profileOk
                  ? 'brand-gradient text-white shadow-[0_8px_20px_-6px_rgba(2,132,199,0.65)] hover:brightness-105'
                  : 'bg-[#0b1f33] text-white hover:bg-[#133252]',
              )}
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-4" />}
              <span>{canQuickSubmit && profileOk ? t.hero.submitDirect : t.hero.submitExpand}</span>
            </button>
          </div>
        </div>
      </motion.form>

      {/* Topic Prompt Chips Row */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.45, delay: 0.16 }}
        className="mt-3.5 flex flex-wrap items-center justify-center gap-2"
      >
        {PROMPTS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => applyPrompt(p)}
            className="press glass-soft inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[12.5px] font-medium text-ink hover:bg-white/50"
          >
            <span className="text-east">/</span>
            <span>{p.label}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => openPublish()}
          className="press glass-soft inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[12.5px] font-semibold text-east ring-1 ring-east/25 hover:bg-white/50"
        >
          <Sparkles className="size-3.5" aria-hidden />
          {t.hero.freeWrite}
        </button>
      </motion.div>
    </section>
  )
}
