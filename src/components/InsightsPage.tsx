import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Heart, Bookmark, Eye, MessageSquare, Mail, FileText, Sparkles, ArrowUpRight } from 'lucide-react'
import { api, compact, timeAgo, type ActivityItem } from '../lib/api'
import { CATEGORIES } from '../lib/constants'
import { useApp } from '../lib/ctx'
import { go } from '../lib/store'

const safeDecode = (s: string) => {
  if (!s) return '读者'
  try { return decodeURIComponent(s) } catch { return s }
}

export function InsightsPage() {
  const { stats, t, refreshKey } = useApp()
  const [feed, setFeed] = useState<ActivityItem[]>([])

  useEffect(() => {
    let alive = true
    api.activity().then((r) => { if (alive) setFeed(r.items) }).catch(() => {})
    return () => { alive = false }
  }, [refreshKey])

  const chartData = CATEGORIES.map((c) => ({
    name: t.cats[c.id].label,
    count: stats?.byCategory[c.id] ?? 0,
    color: c.tint,
  }))

  const kpis = [
    { label: t.stats.posts, value: stats?.total ?? 0, icon: FileText, color: '#0284c7' },
    { label: t.stats.views, value: stats?.views ?? 0, icon: Eye, color: '#0891b2' },
    { label: t.stats.likes, value: stats?.likes ?? 0, icon: Heart, color: '#e15a47' },
    { label: t.stats.bookmarks, value: stats?.bookmarks ?? 0, icon: Bookmark, color: '#2563eb' },
    { label: `${t.stats.comments} / ${t.stats.submissions}`, value: (stats?.comments ?? 0) + (stats?.submissions ?? 0), icon: MessageSquare, color: '#0d9488' },
  ]

  const kindLabel = (k: ActivityItem['kind']) => ({
    publish: '发布了新作品',
    like: '点赞了作品',
    bookmark: '收藏了作品',
    comment: '发表了评论',
    submission: '发送了投稿信件',
  }[k])

  const kindIcon = (k: ActivityItem['kind']) => ({
    publish: Sparkles,
    like: Heart,
    bookmark: Bookmark,
    comment: MessageSquare,
    submission: Mail,
  }[k])

  return (
    <section className="mx-auto max-w-[1280px] space-y-6 pb-16 pt-3">
      <div>
        <h1 className="font-display text-[30px] font-bold tracking-tight text-ink sm:text-[34px]">
          {t.insightsPage.title}
        </h1>
        <p className="mt-1.5 max-w-[680px] text-[14px] text-mute">{t.insightsPage.desc}</p>
      </div>

      {/* Real KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((k) => (
          <div key={k.label} className="glass rounded-[22px] p-4">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-mute">{k.label}</span>
              <span className="grid size-8 place-items-center rounded-xl bg-white/80 shadow-sm" style={{ color: k.color }}>
                <k.icon className="size-4" />
              </span>
            </div>
            <p className="mt-2.5 text-[26px] font-bold tracking-tight tabular-nums text-ink">
              {compact(k.value)}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Category Distribution Recharts Bar Chart */}
        <div className="glass rounded-[26px] p-5 sm:p-6 lg:col-span-7">
          <h2 className="mb-4 text-[16px] font-bold text-ink">{t.insightsPage.chartTitle}</h2>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 8 }}>
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#284663' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#5a7794' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(14, 165, 233, 0.08)' }}
                  contentStyle={{
                    borderRadius: 14,
                    border: '1px solid rgba(255,255,255,0.9)',
                    background: 'rgba(255,255,255,0.92)',
                    backdropFilter: 'blur(16px)',
                    boxShadow: '0 12px 30px -10px rgba(11,31,51,0.2)',
                  }}
                />
                <Bar dataKey="count" radius={[10, 10, 4, 4]} maxBarSize={42}>
                  {chartData.map((entry, idx) => <Cell key={idx} fill={entry.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Real-Time Activity Stream */}
        <div className="glass flex flex-col rounded-[26px] p-5 sm:p-6 lg:col-span-5">
          <h2 className="mb-4 text-[16px] font-bold text-ink">{t.insightsPage.feedTitle}</h2>
          {feed.length === 0 ? (
            <p className="py-12 text-center text-[13.5px] text-mute">{t.insightsPage.noFeed}</p>
          ) : (
            <div className="no-scrollbar max-h-[300px] space-y-2.5 overflow-y-auto pr-1">
              {feed.map((item) => {
                const Icon = kindIcon(item.kind)
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(`/post/${item.postId}`)}
                    className="press flex w-full items-start gap-3 rounded-2xl bg-white/65 p-3 text-left ring-1 ring-sky-900/[0.05] hover:bg-white"
                  >
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-sky-500/10 text-east">
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] text-ink">
                        <b className="font-semibold">{safeDecode(item.actor)}</b>{' '}
                        <span className="text-mute">{kindLabel(item.kind)}</span>
                      </p>
                      <p className="mt-0.5 truncate text-[12.5px] font-medium text-ink-2">《{item.postTitle}》</p>
                      {item.detail && item.kind !== 'publish' && (
                        <p className="mt-0.5 truncate text-[11.5px] text-mute">“{item.detail}”</p>
                      )}
                    </div>
                    <span className="flex shrink-0 items-center gap-0.5 text-[11px] text-mute">
                      {timeAgo(item.createdAt)} <ArrowUpRight className="size-3" />
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
