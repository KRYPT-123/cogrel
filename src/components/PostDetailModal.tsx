import { useEffect, useState } from 'react'
import {
  X, Mail, Copy, Check, Heart, Bookmark, Share2, Eye, Clock, Trash2, ExternalLink, Send, MessageSquare, CheckCircle2, Loader2,
} from 'lucide-react'
import { toast } from 'sonner'
import { api, compact, timeAgo, type Post } from '../lib/api'
import { catOf, typeOf } from '../lib/constants'
import { useApp } from '../lib/ctx'
import { cn, EMAIL_RE, go, useLiked, useMine, useProfile, useSaved } from '../lib/store'
import { Avatar, inputCls } from './Profile'
import { ModalShell } from './ModalShell'

export function PostDetailModal({ postId, onClose }: { postId: string | null; onClose: () => void }) {
  const { bumpRefresh, t } = useApp()
  const [profile] = useProfile()
  const [mine, setMine] = useMine()
  const [saved, setSaved] = useSaved()
  const [liked, setLiked] = useLiked()

  const [post, setPost] = useState<Post | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copiedEmail, setCopiedEmail] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // In-app direct submission form state
  const [showSubForm, setShowSubForm] = useState(false)
  const [senderName, setSenderName] = useState(profile.name)
  const [senderEmail, setSenderEmail] = useState(profile.email)
  const [subSubject, setSubSubject] = useState('')
  const [subMessage, setSubMessage] = useState('')
  const [subBusy, setSubBusy] = useState(false)
  const [subResult, setSubResult] = useState<{ smtpSent: boolean; mailtoUrl: string } | null>(null)

  // Real comment state
  const [cmtName, setCmtName] = useState(profile.name)
  const [cmtBody, setCmtBody] = useState('')
  const [cmtBusy, setCmtBusy] = useState(false)

  useEffect(() => {
    if (!postId) { setPost(null); setConfirmDelete(false); setShowSubForm(false); setSubResult(null); return }
    let alive = true
    setLoading(true); setError(''); setConfirmDelete(false); setShowSubForm(false); setSubResult(null)
    api.get(postId)
      .then((p) => {
        if (!alive) return
        setPost(p)
        setSubSubject(`【Cogrel 投稿/交流】关于《${p.title}》`)
        setSenderName(profile.name)
        setSenderEmail(profile.email)
        setCmtName(profile.name)
      })
      .catch((e) => { if (alive) setError((e as Error).message) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [postId]) // eslint-disable-line react-hooks/exhaustive-deps

  const isLiked = post ? (post.likedByMe ?? liked.includes(post.id)) : false
  const isSaved = post ? (post.bookmarkedByMe ?? saved.includes(post.id)) : false
  const manageToken = post ? mine[post.id] : undefined

  const email = post?.author.email || ''
  const mailSubject = post ? `【Cogrel 投稿/交流】关于《${post.title}》` : ''
  const mailBody = post
    ? `你好 ${post.author.name}：\n\n我在 Cogrel（东西方交流与跨境服务平台）看到了你发布的《${post.title}》，想向你投稿或进一步交流：\n\n`
    : ''
  const mailtoHref = email
    ? `mailto:${email}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`
    : ''

  const copyEmail = async () => {
    if (!email) return
    try {
      await navigator.clipboard.writeText(email)
      setCopiedEmail(true)
      toast.success('作者邮箱已复制', { description: `${email}` })
      setTimeout(() => setCopiedEmail(false), 2000)
    } catch {
      toast.error('复制失败，请手动选中邮箱复制')
    }
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(location.href)
      toast.success('作品链接已复制，可直接分享给朋友')
    } catch {
      toast.error('复制链接失败')
    }
  }

  const toggleLike = async () => {
    if (!post) return
    try {
      const res = await api.like(post.id)
      setPost({ ...post, likes: res.likes, likedByMe: res.liked })
      setLiked((prev) => (res.liked ? [...new Set([...prev, post.id])] : prev.filter((x) => x !== post.id)))
      bumpRefresh()
      if (res.liked) toast.success('点赞成功，已写入真实统计')
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  const toggleSave = async () => {
    if (!post) return
    try {
      const res = await api.bookmark(post.id)
      setPost({ ...post, bookmarks: res.bookmarks, bookmarkedByMe: res.bookmarked })
      setSaved((prev) => (res.bookmarked ? [post.id, ...prev.filter((x) => x !== post.id)] : prev.filter((x) => x !== post.id)))
      bumpRefresh()
      toast.success(res.bookmarked ? '已收藏，并同步给作者反馈' : '已取消收藏')
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!post) return
    const name = cmtName.trim() || '热心读者'
    if (cmtBody.trim().length < 2) {
      toast.error('评论至少 2 个字')
      return
    }
    setCmtBusy(true)
    try {
      const item = await api.comment(post.id, { authorName: name, authorEmail: profile.email, content: cmtBody.trim() })
      setPost({ ...post, comments: [item, ...(post.comments || [])], commentCount: (post.commentCount || 0) + 1 })
      setCmtBody('')
      bumpRefresh()
      toast.success('评论已发布！')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setCmtBusy(false)
    }
  }

  const handleSubmitMail = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!post) return
    if (!senderName.trim()) { toast.error('请填写你的署名'); return }
    if (!EMAIL_RE.test(senderEmail.trim())) { toast.error('请填写你的有效回复邮箱'); return }
    if (subMessage.trim().length < 10) { toast.error('正文至少 10 个字'); return }
    setSubBusy(true)
    try {
      const res = await api.submit(post.id, {
        senderName: senderName.trim(),
        senderEmail: senderEmail.trim().toLowerCase(),
        subject: subSubject.trim() || mailSubject,
        message: subMessage.trim(),
      })
      setSubResult({ smtpSent: res.smtpSent, mailtoUrl: res.mailtoUrl })
      setSubMessage('')
      setPost({ ...post, submissionCount: (post.submissionCount || 0) + 1 })
      bumpRefresh()
      toast.success(res.smtpSent ? '真实邮件已发送至作者邮箱并同步收件箱！' : '已真实送达作者的 Cogrel 收件箱！')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSubBusy(false)
    }
  }

  const handleDelete = async () => {
    if (!post || !manageToken) return
    setDeleting(true)
    try {
      await api.remove(post.id, manageToken)
      setMine((m) => { const next = { ...m }; delete next[post.id]; return next })
      bumpRefresh()
      toast.success('作品已删除')
      onClose()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setDeleting(false)
    }
  }

  const cat = post ? catOf(post.category) : null
  const pType = post ? typeOf(post.type) : null

  return (
    <ModalShell open={Boolean(postId)} onClose={onClose} maxWidthClass="max-w-[800px]" ariaLabel={post?.title || '作品详情'}>
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-sky-900/[0.08] px-5 py-3.5 sm:px-6">
        <div className="flex items-center gap-2">
          {cat && (
            <button
              type="button"
              onClick={() => go(`/c/${cat.id}`)}
              className="press inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 text-[12px] font-semibold ring-1 ring-sky-900/[0.06]"
              style={{ color: cat.tint }}
            >
              <cat.icon className="size-3.5" aria-hidden /> {t.cats[cat.id].label}
            </button>
          )}
          {pType && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-900/[0.05] px-2.5 py-1 text-[12px] text-ink-2">
              <pType.icon className="size-3.5" aria-hidden /> {t.types[pType.id].label}
            </span>
          )}
        </div>
        <button type="button" onClick={onClose} aria-label="关闭详情" className="press grid size-8 place-items-center rounded-full text-mute hover:bg-sky-900/[0.06] hover:text-ink">
          <X className="size-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="no-scrollbar flex-1 overflow-y-auto px-5 py-5 sm:px-7">
        {loading && (
          <div className="space-y-4 py-6">
            <div className="h-7 w-3/4 animate-pulse rounded-lg bg-sky-900/[0.07]" />
            <div className="h-52 w-full animate-pulse rounded-2xl bg-sky-900/[0.06]" />
            <div className="h-4 w-full animate-pulse rounded bg-sky-900/[0.05]" />
          </div>
        )}

        {error && !loading && (
          <div className="py-12 text-center">
            <p className="text-[15px] font-medium text-coral">{error}</p>
            <button onClick={onClose} className="press mt-4 rounded-full bg-ink px-5 py-2 text-[13px] text-white">返回</button>
          </div>
        )}

        {post && !loading && (
          <>
            <h1 className="font-display text-[24px] font-bold leading-snug tracking-tight text-ink sm:text-[28px]">
              {post.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-mute">
              <span className="flex items-center gap-2 font-semibold text-ink-2">
                <Avatar name={post.author.name} size={24} />
                {post.author.name}
              </span>
              <span className="flex items-center gap-1"><Clock className="size-3.5" aria-hidden /> {timeAgo(post.createdAt)}</span>
              <span className="flex items-center gap-1 tabular-nums"><Eye className="size-3.5" aria-hidden /> {compact(post.views)} {t.stats.views}</span>
              <span className="flex items-center gap-1 tabular-nums"><Heart className="size-3.5 text-coral" aria-hidden /> {compact(post.likes)} {t.stats.likes}</span>
              <span className="flex items-center gap-1 tabular-nums"><Bookmark className="size-3.5 text-east" aria-hidden /> {compact(post.bookmarks ?? 0)} {t.stats.bookmarks}</span>
            </div>

            {post.cover && (
              <div className="mt-5 overflow-hidden rounded-2xl ring-1 ring-sky-900/[0.08]">
                <img src={post.cover} alt={post.title} className="max-h-[380px] w-full object-cover" />
              </div>
            )}

            <div className="prose-dxh mt-6">{post.content}</div>

            {post.tags.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-1.5">
                {post.tags.map((tg) => (
                  <span key={tg} className="rounded-full bg-sky-500/10 px-3 py-1 text-[12px] font-medium text-east">
                    #{tg}
                  </span>
                ))}
              </div>
            )}

            {/* Direct Author Contact & Real Email / Inbox Submission Card */}
            <div className="mt-7 rounded-[24px] border border-sky-500/20 bg-gradient-to-br from-white/95 via-sky-50/75 to-blue-50/70 p-5 shadow-[0_14px_34px_-16px_rgba(2,132,199,0.28)]">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3.5">
                  <Avatar name={post.author.name} size={46} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[16px] font-bold text-ink">{post.author.name}</span>
                      <span className="rounded-full bg-jade/12 px-2.5 py-0.5 text-[11px] font-semibold text-jade">
                        {t.detail.openMailBadge}
                      </span>
                    </div>
                    {post.author.bio && <p className="mt-0.5 text-[13px] text-ink-2">{post.author.bio}</p>}
                    <div className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-[13px] font-medium text-west ring-1 ring-sky-500/20">
                      <Mail className="size-3.5 shrink-0" aria-hidden />
                      <span className="select-all truncate">{email}</span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <a
                    href={mailtoHref}
                    className="press brand-gradient inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12.5px] font-semibold text-white shadow hover:brightness-105"
                  >
                    <Send className="size-3.5" aria-hidden />
                    {t.detail.directMailBtn}
                    <ExternalLink className="size-3 opacity-80" aria-hidden />
                  </a>
                  <button
                    type="button"
                    onClick={() => setShowSubForm((v) => !v)}
                    className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-3.5 text-[12.5px] font-semibold text-white hover:bg-ink/90"
                  >
                    <Mail className="size-3.5" /> {t.detail.inAppSubmitBtn}
                  </button>
                  <button
                    type="button"
                    onClick={copyEmail}
                    className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3 text-[12.5px] font-medium text-ink ring-1 ring-sky-900/10 hover:bg-sky-50"
                  >
                    {copiedEmail ? <Check className="size-3.5 text-jade" /> : <Copy className="size-3.5 text-mute" />}
                    {copiedEmail ? t.detail.copied : t.detail.copyEmail}
                  </button>
                </div>
              </div>

              <p className="mt-3 border-t border-sky-900/[0.06] pt-2.5 text-[12px] leading-relaxed text-mute">
                {t.detail.mailNote}
              </p>

              {/* Inline In-Platform Submission Form */}
              {showSubForm && (
                <form onSubmit={handleSubmitMail} className="mt-4 space-y-3 rounded-2xl bg-white/85 p-4 ring-1 ring-sky-900/[0.08]">
                  <p className="text-[14px] font-bold text-ink">{t.detail.submitFormTitle}</p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input value={senderName} onChange={(e) => setSenderName(e.target.value)} placeholder={t.detail.senderName} className={inputCls(false)} maxLength={40} />
                    <input type="email" value={senderEmail} onChange={(e) => setSenderEmail(e.target.value)} placeholder={t.detail.senderEmail} className={inputCls(false)} maxLength={120} />
                  </div>
                  <input value={subSubject} onChange={(e) => setSubSubject(e.target.value)} placeholder={t.detail.subject} className={inputCls(false)} maxLength={120} />
                  <textarea
                    value={subMessage}
                    onChange={(e) => setSubMessage(e.target.value)}
                    rows={4}
                    placeholder={t.detail.message}
                    className="w-full rounded-xl border border-sky-900/10 bg-white p-3 text-[13.5px] text-ink outline-none focus:border-east"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {subResult ? (
                      <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-jade">
                        <CheckCircle2 className="size-4" />
                        <span>{subResult.smtpSent ? '已通过 SMTP 真实发往作者邮箱并同步收件箱！' : '已真实送达作者的 Cogrel 收件箱！'}</span>
                        {!subResult.smtpSent && (
                          <a href={subResult.mailtoUrl} className="font-semibold text-east underline">
                            同时用本地邮箱再寄一份 →
                          </a>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11.5px] text-mute">作者将在 Cogrel「收件箱」实时收到此信</span>
                    )}
                    <button type="submit" disabled={subBusy} className="press brand-gradient inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold text-white">
                      {subBusy ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
                      {t.detail.sendSubmission}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Real Persistent Comments Section */}
            <div className="mt-7 border-t border-sky-900/[0.08] pt-6">
              <h2 className="flex items-center gap-2 text-[16px] font-bold text-ink">
                <MessageSquare className="size-4 text-east" />
                {t.detail.commentsTitle}
                <span className="rounded-full bg-sky-500/10 px-2 py-0.5 text-[12px] tabular-nums text-east">
                  {post.comments?.length ?? 0}
                </span>
              </h2>

              <form onSubmit={handleComment} className="mt-3.5 space-y-2.5 rounded-2xl bg-sky-50/55 p-3.5 ring-1 ring-sky-900/[0.06]">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    value={cmtName}
                    onChange={(e) => setCmtName(e.target.value)}
                    placeholder={t.detail.commentName}
                    maxLength={30}
                    className="h-9 rounded-xl border border-sky-900/10 bg-white px-3 text-[13px] text-ink outline-none focus:border-east sm:w-[160px]"
                  />
                  <input
                    value={cmtBody}
                    onChange={(e) => setCmtBody(e.target.value)}
                    placeholder={t.detail.commentPlaceholder}
                    maxLength={1000}
                    className="h-9 flex-1 rounded-xl border border-sky-900/10 bg-white px-3 text-[13px] text-ink outline-none focus:border-east"
                  />
                  <button
                    type="submit"
                    disabled={cmtBusy}
                    className="press h-9 shrink-0 rounded-xl bg-ink px-4 text-[13px] font-semibold text-white hover:bg-ink/90 disabled:opacity-60"
                  >
                    {cmtBusy ? '...' : t.detail.commentSend}
                  </button>
                </div>
              </form>

              <div className="mt-4 space-y-2.5">
                {(!post.comments || post.comments.length === 0) ? (
                  <p className="py-5 text-center text-[13px] text-mute">{t.detail.noComments}</p>
                ) : (
                  post.comments.map((c) => (
                    <div key={c.id} className="flex items-start gap-3 rounded-2xl bg-white/75 p-3.5 ring-1 ring-sky-900/[0.05]">
                      <Avatar name={c.authorName} size={30} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-[12px]">
                          <span className="font-semibold text-ink">{c.authorName}</span>
                          <span className="text-mute">{timeAgo(c.createdAt)}</span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink-2">{c.content}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Bottom Interactive Feedback Bar */}
      {post && !loading && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sky-900/[0.08] bg-white/60 px-5 py-3 backdrop-blur sm:px-7">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLike}
              className={cn(
                'press inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium ring-1 transition-colors',
                isLiked ? 'bg-coral/12 text-coral ring-coral/30' : 'bg-white/90 text-ink-2 ring-sky-900/[0.08] hover:bg-white',
              )}
            >
              <Heart className={cn('size-4', isLiked && 'fill-current')} />
              <span>{isLiked ? t.detail.liked : t.detail.like}</span>
              <span className="tabular-nums font-semibold">{compact(post.likes)}</span>
            </button>
            <button
              type="button"
              onClick={toggleSave}
              className={cn(
                'press inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium ring-1 transition-colors',
                isSaved ? 'bg-sky-500/12 text-east ring-sky-500/30' : 'bg-white/90 text-ink-2 ring-sky-900/[0.08] hover:bg-white',
              )}
            >
              <Bookmark className={cn('size-4', isSaved && 'fill-current')} />
              <span>{isSaved ? t.detail.saved : t.detail.save}</span>
              <span className="tabular-nums font-semibold">{compact(post.bookmarks ?? 0)}</span>
            </button>
            <button
              type="button"
              onClick={copyLink}
              className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-white/90 px-3.5 text-[13px] font-medium text-ink-2 ring-1 ring-sky-900/[0.08] hover:bg-white"
            >
              <Share2 className="size-4" /> {t.detail.share}
            </button>
          </div>

          {manageToken && (
            <div>
              {confirmDelete ? (
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => setConfirmDelete(false)} className="press h-8 rounded-full px-3 text-[12px] text-mute hover:bg-sky-900/[0.05]">{t.detail.cancel}</button>
                  <button type="button" disabled={deleting} onClick={handleDelete} className="press h-8 rounded-full bg-coral px-3.5 text-[12px] font-semibold text-white">
                    {deleting ? '...' : t.detail.confirmDelete}
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className="press inline-flex h-9 items-center gap-1 rounded-full px-3 text-[12.5px] text-mute hover:bg-coral/10 hover:text-coral">
                  <Trash2 className="size-3.5" /> {t.detail.deleteMine}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </ModalShell>
  )
}
