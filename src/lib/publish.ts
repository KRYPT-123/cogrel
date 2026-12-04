import { useState } from 'react'
import { toast } from 'sonner'
import { api } from './api'
import type { Draft } from './ctx'
import { useApp } from './ctx'
import { EMAIL_RE, go, useMine, type Profile } from './store'

export type DraftErrors = Partial<Record<'title' | 'content' | 'category' | 'type' | 'authorName' | 'authorEmail' | 'cover', string>>

export function validate(d: Draft, p: Profile): DraftErrors {
  const e: DraftErrors = {}
  if (d.title.trim().length < 2) e.title = '标题至少 2 个字'
  if (d.content.trim().length < 5) e.content = '正文至少 5 个字'
  if (!d.category) e.category = '请选择一个话题分类'
  if (!p.name.trim()) e.authorName = '请填写作者署名'
  if (!EMAIL_RE.test(p.email.trim())) e.authorEmail = '请填写可以正常收信的邮箱'
  if (d.cover && d.cover.size > 8 * 1024 * 1024) e.cover = '封面不能超过 8MB'
  return e
}

export function usePublish() {
  const { bumpRefresh } = useApp()
  const [, setMine] = useMine()
  const [busy, setBusy] = useState(false)
  const publish = async (d: Draft, p: Profile): Promise<{ ok: true; id: string } | { ok: false; fields?: DraftErrors }> => {
    const errs = validate(d, p)
    const msgs = Object.values(errs).filter(Boolean)
    if (msgs.length) {
      toast.error(`还差一点即可发布：${msgs.join('；')}`)
      return { ok: false, fields: errs }
    }
    const f = new FormData()
    f.set('title', d.title.trim()); f.set('content', d.content.trim())
    f.set('category', d.category); f.set('type', d.type)
    f.set('tags', JSON.stringify(d.tags))
    f.set('authorName', p.name.trim()); f.set('authorEmail', p.email.trim()); f.set('authorBio', p.bio.trim())
    if (d.cover) f.set('cover', d.cover)
    setBusy(true)
    try {
      const { id, token, earnedTicket } = await api.create(f)
      setMine((m) => ({ ...m, [id]: token }))
      bumpRefresh()
      toast.success(earnedTicket ? '发布成功！已奖励 +1 次潮玩盲盒抽卡机会 🎁' : '发布成功！作品已公开展示在广场', {
        description: earnedTicket ? '去左侧「潮玩盲盒」撕开你的专属盲盒吧！' : '读者可通过点赞、收藏、评论及你的邮箱与你互动',
        action: { label: earnedTicket ? '去抽盲盒' : '立即查看', onClick: () => go(earnedTicket ? '/blindbox' : `/post/${id}`) },
      })
      return { ok: true, id }
    } catch (err) {
      const e = err as Error & { fields?: DraftErrors }
      toast.error(e.message)
      return { ok: false, fields: e.fields }
    } finally {
      setBusy(false)
    }
  }
  return { publish, busy }
}
