import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Mail, Heart, Bookmark, Eye, FileText, ArrowUpRight, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { api, compact, type AuthorSummary } from '../lib/api'
import { catOf } from '../lib/constants'
import { useApp } from '../lib/ctx'
import { go } from '../lib/store'
import { Avatar } from './Profile'

export function AuthorsPage() {
  const { t, refreshKey } = useApp()
  const [authors, setAuthors] = useState<AuthorSummary[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setLoading(true)
    api.authors()
      .then((res) => { if (alive) setAuthors(res.items) })
      .catch((e) => toast.error((e as Error).message))
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [refreshKey])

  const copyMail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email)
      toast.success(`已复制邮箱：${email}`)
    } catch {
      toast.error('复制失败')
    }
  }

  return (
    <section className="mx-auto max-w-[1280px] pb-16 pt-3">
      <div className="mb-6">
        <h1 className="font-display text-[30px] font-bold tracking-tight text-ink sm:text-[34px]">
          {t.authorsPage.title}
        </h1>
        <p className="mt-1.5 max-w-[680px] text-[14px] text-mute">{t.authorsPage.desc}</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass h-[230px] animate-pulse rounded-[24px] p-5" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {authors.map((a, idx) => (
            <motion.div
              key={a.email}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.24) }}
              className="glass flex flex-col rounded-[24px] p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]"
            >
              <div className="flex items-start gap-3.5">
                <Avatar name={a.name} size={48} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="truncate text-[16.5px] font-bold text-ink">{a.name}</h2>
                    <span className="shrink-0 rounded-full bg-sky-500/10 px-2.5 py-0.5 text-[11.5px] font-semibold text-east">
                      {a.postCount} {t.authorsPage.postsUnit}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-[12.5px] text-mute">{a.bio || t.subtitle}</p>
                  <button
                    type="button"
                    onClick={() => copyMail(a.email)}
                    className="mt-1.5 inline-flex max-w-full items-center gap-1 rounded-lg bg-white/75 px-2 py-0.5 text-[11.5px] font-medium text-west ring-1 ring-sky-900/[0.06] hover:bg-white"
                  >
                    <Mail className="size-3 shrink-0" />
                    <span className="truncate">{a.email}</span>
                    <Copy className="size-2.5 shrink-0 opacity-60" />
                  </button>
                </div>
              </div>

              {/* Categories */}
              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {a.categories.map((cid) => {
                  const c = catOf(cid)
                  return (
                    <span key={cid} className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-medium text-ink-2 ring-1 ring-sky-900/[0.06]">
                      <c.icon className="size-3 text-east" /> {t.cats[cid]?.label || c.label}
                    </span>
                  )
                })}
              </div>

              {/* Latest Post Link */}
              {a.latestPostId && (
                <button
                  type="button"
                  onClick={() => go(`/post/${a.latestPostId}`)}
                  className="mt-3.5 flex items-center gap-2 rounded-xl bg-white/55 px-3 py-2 text-left text-[12.5px] text-ink-2 ring-1 ring-sky-900/[0.05] hover:bg-white/90 hover:text-ink"
                >
                  <FileText className="size-3.5 shrink-0 text-east" />
                  <span className="truncate flex-1">{a.latestTitle}</span>
                  <ArrowUpRight className="size-3.5 shrink-0 text-mute" />
                </button>
              )}

              {/* Real Aggregated Metrics */}
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-sky-900/[0.07] pt-3.5 text-[12px] text-mute">
                <div className="flex items-center gap-3 tabular-nums">
                  <span className="flex items-center gap-1" title={t.stats.likes}><Heart className="size-3.5 text-coral" /> {compact(a.totalLikes)}</span>
                  <span className="flex items-center gap-1" title={t.stats.bookmarks}><Bookmark className="size-3.5 text-east" /> {compact(a.totalBookmarks)}</span>
                  <span className="flex items-center gap-1" title={t.stats.views}><Eye className="size-3.5" /> {compact(a.totalViews)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <a
                    href={`mailto:${a.email}?subject=${encodeURIComponent(`【Cogrel 交流与投稿】致 ${a.name}`)}`}
                    className="press brand-gradient inline-flex h-8 items-center gap-1 rounded-full px-3 text-[12px] font-semibold text-white shadow-sm"
                  >
                    <Mail className="size-3" /> {t.authorsPage.contact}
                  </a>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </section>
  )
}
