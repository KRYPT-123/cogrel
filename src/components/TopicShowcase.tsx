import { motion } from 'motion/react'
import { ArrowUpRight, Waves, Wrench } from 'lucide-react'
import { CATEGORIES, type CategoryId } from '../lib/constants'
import { useApp } from '../lib/ctx'
import { go } from '../lib/store'

const SHOWCASE_CATS: CategoryId[] = ['culture', 'trade', 'study', 'language', 'law', 'life']

export function TopicShowcase({ activeCategory }: { activeCategory: string }) {
  const { stats, t } = useApp()
  const modules = SHOWCASE_CATS.map((id) => CATEGORIES.find((c) => c.id === id)!)

  const pickCategory = (id: CategoryId) => {
    go(`/c/${id}`)
    setTimeout(() => document.getElementById('plaza')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40)
  }

  return (
    <section aria-label={t.nav.topicsTitle} className="mx-auto mt-3 max-w-[1280px]">
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
        {/* Left Featured Oceanic Banner Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          onClick={() => go('/services')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go('/services') } }}
          className="group relative min-h-[212px] cursor-pointer overflow-hidden rounded-[24px] shadow-[var(--shadow-glass)] ring-1 ring-white/80 transition-all duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)] lg:col-span-4"
        >
          <img
            src="/images/hero-banner.jpg"
            alt="Cogrel 东西方交流"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-[#071f36]/90 via-[#0a2d4d]/50 to-sky-500/15" />
          <div className="relative flex h-full flex-col justify-between p-5 text-white">
            <div className="flex items-center justify-between">
              <span className="glass-dark inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-medium text-sky-100">
                <Waves className="size-3 text-sky-300" aria-hidden />
                {t.showcase.badge}
              </span>
              <span className="glass-dark grid size-8 place-items-center rounded-full text-white/95 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="size-4" />
              </span>
            </div>
            <div>
              <h2 className="font-display text-[22px] font-bold leading-snug tracking-tight">
                {t.showcase.title}
              </h2>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-sky-100/85">
                {t.showcase.desc}
              </p>
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/18 px-3 py-1 text-[11.5px] font-semibold text-white backdrop-blur-md">
                <Wrench className="size-3" /> {t.showcase.cta}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Right 2x3 Liquid Glass Topic Channel Grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:col-span-8">
          {modules.map((m, idx) => {
            const count = stats?.byCategory[m.id] ?? 0
            const isSelected = activeCategory === m.id
            const catT = t.cats[m.id]
            return (
              <motion.button
                key={m.id}
                type="button"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, delay: 0.16 + idx * 0.03, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => pickCategory(m.id)}
                className={`press group glass relative flex h-[100px] items-center gap-3.5 overflow-hidden rounded-[22px] p-2.5 text-left transition-all duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)] ${
                  isSelected ? 'ring-2 ring-east/65' : ''
                }`}
              >
                <div className="relative h-full w-[94px] shrink-0 overflow-hidden rounded-[15px] bg-sky-900/5">
                  <img
                    src={m.image}
                    alt={catT.label}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover:scale-[1.04]"
                  />
                  <span
                    className="absolute bottom-1.5 left-1.5 grid size-6 place-items-center rounded-lg bg-white/90 shadow-sm backdrop-blur"
                    style={{ color: m.tint }}
                  >
                    <m.icon className="size-3.5" strokeWidth={2} aria-hidden />
                  </span>
                </div>

                <div className="min-w-0 flex-1 pr-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[14.5px] font-semibold text-ink">{catT.label}</span>
                    {count > 0 && (
                      <span className="shrink-0 rounded-full bg-sky-500/10 px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums text-east">
                        {count}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-mute">
                    {catT.desc}
                  </p>
                </div>
              </motion.button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
