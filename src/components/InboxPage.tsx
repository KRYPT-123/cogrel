import { useEffect, useState } from 'react'
import { Mail, Bell, Heart, Bookmark, MessageSquare, CheckCircle2, Send, ArrowUpRight } from 'lucide-react'
import { api, timeAgo, type ActivityItem, type SubmissionItem } from '../lib/api'
import { useApp } from '../lib/ctx'
import { go, useMine, useProfile } from '../lib/store'
import { ProfileChip } from './Profile'

const safeDecode = (s: string) => {
  if (!s) return '读者'
  try { return decodeURIComponent(s) } catch { return s }
}

export function InboxPage() {
  const { t, refreshKey } = useApp()
  const [profile] = useProfile()
  const [mine] = useMine()
  const [tab, setTab] = useState<'sub' | 'act'>('sub')
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([])
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)

  const mineIds = Object.keys(mine)

  useEffect(() => {
    let alive = true
    if (!profile.email && mineIds.length === 0) {
      setSubmissions([]); setActivities([]); setLoading(false); return
    }
    setLoading(true)
    api.inbox(profile.email, mineIds)
      .then((res) => { if (alive) { setSubmissions(res.submissions); setActivities(res.activities) } })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [profile.email, mineIds.join(','), refreshKey])

  return (
    <section className="mx-auto max-w-[1040px] space-y-5 pb-16 pt-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[30px] font-bold tracking-tight text-ink sm:text-[34px]">
            {t.inboxPage.title}
          </h1>
          <p className="mt-1 text-[14px] text-mute">{t.inboxPage.desc}</p>
        </div>
        <ProfileChip />
      </div>

      {!profile.email && mineIds.length === 0 ? (
        <div className="glass rounded-[26px] p-10 text-center">
          <Mail className="mx-auto size-10 text-east/70" />
          <p className="mt-3 text-[15px] font-semibold text-ink">{t.inboxPage.setEmailHint}</p>
        </div>
      ) : (
        <>
          <div className="glass-soft inline-flex rounded-full p-1">
            <button
              type="button"
              onClick={() => setTab('sub')}
              className={`press inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold ${tab === 'sub' ? 'bg-white text-ink shadow-sm' : 'text-mute hover:text-ink'}`}
            >
              <Mail className="size-3.5 text-east" /> {t.inboxPage.tabSub}
              <span className="rounded-full bg-sky-500/12 px-1.5 text-[11px] tabular-nums text-east">{submissions.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('act')}
              className={`press inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold ${tab === 'act' ? 'bg-white text-ink shadow-sm' : 'text-mute hover:text-ink'}`}
            >
              <Bell className="size-3.5 text-coral" /> {t.inboxPage.tabAct}
              <span className="rounded-full bg-coral/12 px-1.5 text-[11px] tabular-nums text-coral">{activities.length}</span>
            </button>
          </div>

          {loading ? (
            <div className="glass h-40 animate-pulse rounded-[24px]" />
          ) : tab === 'sub' ? (
            submissions.length === 0 ? (
              <div className="glass rounded-[24px] p-12 text-center text-[14px] text-mute">{t.inboxPage.emptySub}</div>
            ) : (
              <div className="space-y-3.5">
                {submissions.map((s) => (
                  <div key={s.id} className="glass rounded-[22px] p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-[15.5px] font-bold text-ink">{s.subject}</h3>
                        <p className="mt-1 text-[12.5px] text-mute">
                          来自 <b className="text-ink-2">{s.senderName}</b>（{s.senderEmail}） · 针对作品{' '}
                          <button onClick={() => go(`/post/${s.postId}`)} className="font-medium text-east hover:underline">《{s.postTitle}》</button>
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-jade/12 px-2.5 py-0.5 text-[11px] font-semibold text-jade">
                        <CheckCircle2 className="size-3" /> {s.smtpSent ? t.inboxPage.smtpBadge : t.inboxPage.inboxBadge}
                      </span>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap rounded-2xl bg-white/70 p-3.5 text-[13.5px] leading-relaxed text-ink-2 ring-1 ring-sky-900/[0.05]">
                      {s.message}
                    </p>
                    <div className="mt-3 flex items-center justify-between text-[12px] text-mute">
                      <span>{timeAgo(s.createdAt)}</span>
                      <a
                        href={`mailto:${s.senderEmail}?subject=${encodeURIComponent(`Re: ${s.subject}`)}`}
                        className="press brand-gradient inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-semibold text-white"
                      >
                        <Send className="size-3" /> {t.inboxPage.replyViaMail}
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : activities.length === 0 ? (
            <div className="glass rounded-[24px] p-12 text-center text-[14px] text-mute">{t.inboxPage.emptyAct}</div>
          ) : (
            <div className="space-y-2.5">
              {activities.map((a) => {
                const Icon = a.kind === 'like' ? Heart : a.kind === 'bookmark' ? Bookmark : a.kind === 'comment' ? MessageSquare : Mail
                const verb = a.kind === 'like' ? '赞了你的作品' : a.kind === 'bookmark' ? '收藏了你的作品' : a.kind === 'comment' ? '评论了你的作品' : '向你投递了信件'
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => go(`/post/${a.postId}`)}
                    className="press glass flex w-full items-center gap-3.5 rounded-2xl p-4 text-left hover:bg-white/90"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-500/10 text-east">
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] text-ink">
                        <b>{safeDecode(a.actor)}</b> <span className="text-mute">{verb}</span>{' '}
                        <span className="font-medium text-east">《{a.postTitle}》</span>
                      </p>
                      {a.detail && <p className="mt-0.5 truncate text-[12.5px] text-mute">“{a.detail}”</p>}
                    </div>
                    <span className="flex shrink-0 items-center gap-1 text-[12px] text-mute">
                      {timeAgo(a.createdAt)} <ArrowUpRight className="size-3.5" />
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </>
      )}
    </section>
  )
}
