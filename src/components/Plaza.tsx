import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import {
  Search, Heart, Eye, Bookmark, Mail, Flame, Clock, X, Plus, Sparkles, ArrowLeft, MessageSquare, Pin,
} from 'lucide-react'
import { api, compact, timeAgo, type Post } from '../lib/api'
import { CATEGORIES, TYPES, catOf, typeOf, type PostType } from '../lib/constants'
import { useApp } from '../lib/ctx'
import { cn, go, useLiked, useMine, useSaved } from '../lib/store'
import { Avatar } from './Profile'
import { toast } from 'sonner'

type PlazaProps = {
  mode: 'all' | 'plaza' | 'category' | 'mine' | 'saved'
  category?: string
}

export function Plaza({ mode, category = '' }: PlazaProps) {
  const { refreshKey, bumpRefresh, openPublish, t } = useApp()
  const [mine] = useMine()
  const [saved, setSaved] = useSaved()
  const [liked, setLiked] = useLiked()

  const [sort, setSort] = useState<'latest' | 'hot' | 'likes' | 'bookmarks' | 'views'>('latest')
  const [typeFilter, setTypeFilter] = useState<PostType | ''>('')
  const [q, setQ] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const [items, setItems] = useState<Post[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(q.trim()), 260)
    return () => clearTimeout(timer)
  }, [q])

  const idsFilter = mode === 'mine' ? Object.keys(mine) : undefined

  useEffect(() => {
    let alive = true
    const run = async () => {
      if (idsFilter && idsFilter.length === 0) {
        setItems([]); setTotal(0); setLoading(false); setError('')
        return
      }
      setLoading(true); setError('')
      try {
        const res = await api.list({
          category: mode === 'category' ? category : undefined,
          type: typeFilter || undefined,
          q: debouncedQ || undefined,
          sort,
          ids: idsFilter,
          bookmarked: mode === 'saved',
          limit: 24,
          offset: 0,
        })
        if (!alive) return
        setItems(res.items)
        setTotal(res.total)
      } catch (e) {
        if (!alive) return
        setError((e as Error).message)
      } finally {
        if (alive) setLoading(false)
      }
    }
    run()
    return () => { alive = false }
  }, [mode, category, typeFilter, debouncedQ, sort, refreshKey, mode === 'mine' ? Object.keys(mine).join(',') : ''])

  const loadMore = async () => {
    setLoadingMore(true)
    try {
      const res = await api.list({
        category: mode === 'category' ? category : undefined,
        type: typeFilter || undefined,
        q: debouncedQ || undefined,
        sort,
        ids: idsFilter,
        bookmarked: mode === 'saved',
        limit: 24,
        offset: items.length,
      })
      setItems((prev) => [...prev, ...res.items])
      setTotal(res.total)
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setLoadingMore(false)
    }
  }

  const toggleLike = async (e: React.MouseEvent, post: Post) => {
    e.stopPropagation()
    try {
      const res = await api.like(post.id)
      setItems((prev) => prev.map((p) => (p.id === post.id ? { ...p, likes: res.likes, likedByMe: res.liked } : p)))
      setLiked((prev) => (res.liked ? [...new Set([...prev, post.id])] : prev.filter((x) => x !== post.id)))
      bumpRefresh()
      if (res.liked) toast.success('已点赞，作者将收到真实点赞反馈')
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const toggleSave = async (e: React.MouseEvent, post: Post) => {
    e.stopPropagation()
    try {
      const res = await api.bookmark(post.id)
      setItems((prev) => prev.map((p) => (p.id === post.id ? { ...p, bookmarks: res.bookmarks, bookmarkedByMe: res.bookmarked } : p)))
      setSaved((prev) => (res.bookmarked ? [post.id, ...prev.filter((x) => x !== post.id)] : prev.filter((x) => x !== post.id)))
      bumpRefresh()
      toast.success(res.bookmarked ? '已收藏，并同步至真实收藏数据' : '已取消收藏')
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const activeCatInfo = mode === 'category' && category ? catOf(category) : null
  const isStandalone = mode === 'plaza' || mode === 'mine' || mode === 'saved'

  return (
    <section id="plaza" className={cn('mx-auto max-w-[1280px] pb-16 scroll-mt-20', isStandalone ? 'pt-3' : 'mt-8')}>
      {/* Header for standalone Plaza / Mine / Saved views */}
      {isStandalone && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button onClick={() => go('/')} className="press glass-soft grid size-9 place-items-center rounded-xl text-ink-2 hover:bg-white hover:text-ink" aria-label="返回首页">
              <ArrowLeft className="size-4" />
            </button>
            <div>
              <h1 className="font-display text-[28px] font-bold text-ink sm:text-[32px]">
                {mode === 'mine' ? t.nav.mine : mode === 'saved' ? t.nav.saved : t.nav.plaza}
              </h1>
              <p className="text-[13.5px] text-mute">
                {mode === 'mine'
                  ? '你在当前浏览器发布的公开知识作品，支持查看实时互动数据或管理删除。'
                  : mode === 'saved'
                    ? '你收藏的知识作品均真实同步到服务器，随时回看或邮件联系作者。'
                    : t.plaza.subtitle}
              </p>
            </div>
          </div>
          <button onClick={() => openPublish()} className="press brand-gradient inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold text-white shadow">
            <Plus className="size-4" /> {t.publishWork}
          </button>
        </div>
      )}

      {/* Plaza Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        {mode === 'all' || mode === 'plaza' || mode === 'category' ? (
          <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="作品集分类筛选">
            <FilterTab active={mode === 'all' || mode === 'plaza'} label={t.plaza.all} onClick={() => go(mode === 'plaza' ? '/plaza' : '/')} />
            {CATEGORIES.map((c) => (
              <FilterTab
                key={c.id}
                active={mode === 'category' && category === c.id}
                label={t.cats[c.id].label}
                onClick={() => go(`/c/${c.id}`)}
              />
            ))}
          </div>
        ) : (
          <div className="text-[13.5px] text-mute">{t.plaza.totalCount(total)}</div>
        )}

        {/* Right: Sort & Glass Search */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <div className="glass-soft inline-flex h-9 items-center rounded-full p-0.5 text-[12px]">
            {([
              ['latest', Clock, t.plaza.latest],
              ['hot', Flame, t.plaza.hot],
              ['likes', Heart, t.plaza.mostLiked],
              ['bookmarks', Bookmark, t.plaza.mostSaved],
            ] as const).map(([id, Icon, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSort(id)}
                className={cn(
                  'press flex h-8 items-center gap-1 rounded-full px-2.5 font-medium',
                  sort === id ? 'bg-white text-ink shadow-sm' : 'text-mute hover:text-ink',
                )}
              >
                <Icon className="size-3.5" aria-hidden /> <span className={id === 'likes' || id === 'bookmarks' ? 'hidden sm:inline' : ''}>{label}</span>
              </button>
            ))}
          </div>

          <div className="glass-soft relative flex h-9 flex-1 items-center rounded-full px-3 sm:min-w-[195px] xl:w-[205px] xl:flex-none">
            <Search className="size-4 shrink-0 text-mute" aria-hidden />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.plaza.searchPlaceholder}
              className="ml-2 w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-mute/75"
            />
            {q && (
              <button type="button" onClick={() => setQ('')} aria-label="清空搜索" className="text-mute hover:text-ink">
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Extra Format Filter Strip on dedicated Plaza view */}
      {(mode === 'plaza' || mode === 'category') && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTypeFilter('')}
            className={cn('press h-7 rounded-full px-3 text-[12px] font-medium', typeFilter === '' ? 'bg-[#0b1f33] text-white' : 'glass-soft text-ink-2 hover:bg-white/50')}
          >
            {t.plaza.allTypes}
          </button>
          {TYPES.map((tp) => (
            <button
              key={tp.id}
              type="button"
              onClick={() => setTypeFilter(tp.id)}
              className={cn('press inline-flex h-7 items-center gap-1 rounded-full px-3 text-[12px] font-medium', typeFilter === tp.id ? 'bg-[#0b1f33] text-white' : 'glass-soft text-ink-2 hover:bg-white/50')}
            >
              <tp.icon className="size-3" /> {t.types[tp.id].label}
            </button>
          ))}
        </div>
      )}

      {/* Sub-label row */}
      {(mode === 'all' || mode === 'category') && (
        <div className="mt-3 flex items-center justify-between text-[12.5px] text-mute">
          <p className="flex items-center gap-1.5">
            <Sparkles className="size-3.5 text-east" aria-hidden />
            {activeCatInfo ? (
              <>
                <span className="font-semibold text-ink">{t.cats[activeCatInfo.id].label}</span>
                <span>· {t.cats[activeCatInfo.id].desc}</span>
              </>
            ) : (
              <span>{t.plaza.subtitle}</span>
            )}
          </p>
          <span className="tabular-nums">{t.plaza.totalCount(total)}</span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="glass mt-5 rounded-2xl p-6 text-center">
          <p className="text-[14px] text-coral">{error}</p>
          <button onClick={() => bumpRefresh()} className="press mt-3 rounded-full bg-ink px-4 py-1.5 text-[13px] text-white">重试</button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="glass h-[340px] animate-pulse rounded-[24px] p-3">
              <div className="h-[168px] rounded-[16px] bg-sky-900/[0.06]" />
              <div className="mt-3.5 h-4 w-4/5 rounded bg-sky-900/[0.06]" />
              <div className="mt-2 h-3 w-full rounded bg-sky-900/[0.05]" />
              <div className="mt-1.5 h-3 w-2/3 rounded bg-sky-900/[0.05]" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && items.length === 0 && (
        <div className="glass mt-5 flex flex-col items-center justify-center rounded-[28px] px-6 py-16 text-center">
          <p className="text-[16px] font-semibold text-ink">
            {mode === 'mine' ? t.plaza.emptyMine : mode === 'saved' ? t.plaza.emptySaved : t.plaza.emptyTitle}
          </p>
          <p className="mt-1.5 max-w-[380px] text-[13.5px] text-mute">
            {mode === 'saved' ? t.plaza.emptySavedDesc : t.plaza.emptyDesc}
          </p>
          <button
            onClick={() => (mode === 'saved' ? go('/plaza') : openPublish(activeCatInfo ? { category: activeCatInfo.id } : undefined))}
            className="press brand-gradient mt-5 inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-[13.5px] font-semibold text-white shadow-md"
          >
            {mode === 'saved' ? t.plaza.goPlaza : <><Plus className="size-4" /> {t.plaza.publishFirst}</>}
          </button>
        </div>
      )}

      {/* Works Plaza Grid */}
      {!loading && !error && items.length > 0 && (
        <>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((post, idx) => {
              const cat = catOf(post.category)
              const pType = typeOf(post.type)
              const isLiked = post.likedByMe ?? liked.includes(post.id)
              const isSaved = post.bookmarkedByMe ?? saved.includes(post.id)
              return (
                <motion.article
                  key={post.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.36, delay: Math.min(idx * 0.025, 0.2), ease: [0.22, 1, 0.36, 1] }}
                  onClick={() => go(`/post/${post.id}`)}
                  className="group glass flex cursor-pointer flex-col overflow-hidden rounded-[24px] transition-all duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]"
                >
                  {post.cover ? (
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-sky-900/[0.04]">
                      <img
                        src={post.cover}
                        alt={post.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover:scale-[1.03]"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#071f36]/45 to-transparent" />
                      <span
                        className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md"
                        style={{ color: cat.tint }}
                      >
                        <cat.icon className="size-3" aria-hidden />
                        {t.cats[cat.id].label}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => toggleSave(e, post)}
                        aria-label={isSaved ? '取消收藏' : '收藏'}
                        className={cn(
                          'press absolute right-2.5 top-2.5 grid size-8 place-items-center rounded-full backdrop-blur-md transition-colors',
                          isSaved ? 'bg-east text-white shadow' : 'bg-[#071f36]/40 text-white/95 hover:bg-[#071f36]/60',
                        )}
                      >
                        <Bookmark className={cn('size-3.5', isSaved && 'fill-current')} />
                      </button>
                      <span className="glass-dark absolute bottom-2 right-2.5 rounded-full px-2 py-0.5 text-[10.5px] font-medium text-white/95">
                        {t.types[pType.id].label}
                      </span>
                    </div>
                  ) : (
                    <div
                      className="relative flex aspect-[16/10] w-full flex-col justify-between overflow-hidden p-4"
                      style={{
                        background: `linear-gradient(135deg, ${cat.tint}1c 0%, rgba(255,255,255,0.72) 60%, ${cat.tint}10 100%)`,
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold shadow-sm"
                          style={{ color: cat.tint }}
                        >
                          <cat.icon className="size-3" aria-hidden />
                          {t.cats[cat.id].label}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => toggleSave(e, post)}
                          aria-label={isSaved ? '取消收藏' : '收藏'}
                          className={cn(
                            'press grid size-8 place-items-center rounded-full transition-colors',
                            isSaved ? 'bg-east text-white shadow' : 'bg-white/80 text-mute hover:bg-white hover:text-ink',
                          )}
                        >
                          <Bookmark className={cn('size-3.5', isSaved && 'fill-current')} />
                        </button>
                      </div>
                      <p className="font-display line-clamp-3 text-[16px] font-bold leading-snug text-ink/90">
                        “{post.title}”
                      </p>
                      <span className="inline-flex w-fit items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[10.5px] font-medium text-ink-2">
                        <pType.icon className="size-3" aria-hidden /> {t.types[pType.id].label}
                      </span>
                    </div>
                  )}

                  {/* Body */}
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-ink transition-colors group-hover:text-east">
                      {post.pinned && (
                        <span className="mr-1.5 inline-flex items-center gap-0.5 rounded-full bg-amber-500/18 px-2 py-0.5 align-middle text-[10.5px] font-bold text-amber-600">
                          <Pin className="size-2.5" /> 置顶
                        </span>
                      )}
                      {post.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-mute">
                      {post.summary}
                    </p>

                    {post.tags.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1">
                        {post.tags.slice(0, 3).map((tg) => (
                          <span key={tg} className="rounded-md bg-sky-900/[0.05] px-1.5 py-0.5 text-[11px] text-ink-2">
                            #{tg}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Author Info */}
                    <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-[12px] text-mute">
                      <div className="flex min-w-0 items-center gap-2">
                        <Avatar name={post.author.name} size={24} />
                        <div className="min-w-0">
                          <span className="block truncate font-medium text-ink-2">{post.author.name}</span>
                          <span className="flex items-center gap-1 text-[10.5px] text-east">
                            <Mail className="size-2.5 shrink-0" aria-hidden /> {t.plaza.canEmail} · {timeAgo(post.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Real Interactive Feedback Bar: Views, Likes, Bookmarks, Comments */}
                    <div className="mt-2.5 flex items-center justify-between border-t border-sky-900/[0.06] pt-2.5 text-[12px] tabular-nums text-mute">
                      <span className="flex items-center gap-1" title={t.stats.views}>
                        <Eye className="size-3.5" aria-hidden /> {compact(post.views)}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1" title={t.stats.comments}>
                          <MessageSquare className="size-3.5" aria-hidden /> {post.commentCount ?? 0}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => toggleSave(e, post)}
                          aria-label={isSaved ? '取消收藏' : '收藏'}
                          className={cn(
                            'press flex items-center gap-1 rounded-full px-1.5 py-0.5 transition-colors hover:bg-sky-500/10',
                            isSaved ? 'font-semibold text-east' : 'hover:text-east',
                          )}
                        >
                          <Bookmark className={cn('size-3.5', isSaved && 'fill-current')} />
                          {compact(post.bookmarks ?? 0)}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => toggleLike(e, post)}
                          aria-label={isLiked ? '取消赞' : '点赞'}
                          className={cn(
                            'press flex items-center gap-1 rounded-full px-1.5 py-0.5 transition-colors hover:bg-coral/10',
                            isLiked ? 'font-semibold text-coral' : 'hover:text-coral',
                          )}
                        >
                          <Heart className={cn('size-3.5', isLiked && 'fill-current')} />
                          {compact(post.likes)}
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.article>
              )
            })}
          </div>

          {items.length < total && (
            <div className="mt-8 flex justify-center">
              <button
                onClick={loadMore}
                disabled={loadingMore}
                className="press glass rounded-full px-6 py-2.5 text-[13.5px] font-semibold text-ink hover:bg-white"
              >
                {loadingMore ? t.plaza.loading : t.plaza.loadMore(total - items.length)}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}

function FilterTab({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'press relative h-8 shrink-0 rounded-full px-2.5 text-[13px] font-medium transition-colors',
        active ? 'text-ink' : 'text-mute hover:text-ink',
      )}
    >
      {active && (
        <motion.span
          layoutId="plaza-cat-pill"
          transition={{ type: 'spring', bounce: 0, duration: 0.38 }}
          className="absolute inset-0 rounded-full bg-white/62 shadow-[0_4px_14px_-6px_rgba(11,31,51,0.18)] ring-1 ring-white/75 backdrop-blur-md"
        />
      )}
      <span className={cn('relative', active && 'font-semibold')}>{label}</span>
    </button>
  )
}
