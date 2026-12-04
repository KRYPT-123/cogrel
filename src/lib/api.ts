import type { CategoryId, PostType } from './constants'

export type CommentItem = { id: string; authorName: string; content: string; createdAt: number }

export type Post = {
  id: string
  title: string
  summary: string
  category: CategoryId
  type: PostType
  tags: string[]
  cover: string | null
  likes: number
  bookmarks: number
  views: number
  pinned?: boolean
  commentCount: number
  submissionCount: number
  likedByMe?: boolean
  bookmarkedByMe?: boolean
  createdAt: number
  author: { name: string; email?: string; bio?: string }
  content?: string
  comments?: CommentItem[]
  smtpConfigured?: boolean
}

export type Stats = {
  total: number
  authors: number
  views: number
  likes: number
  bookmarks: number
  comments: number
  submissions: number
  byCategory: Record<CategoryId, number>
  smtpConfigured: boolean
  dbMode?: 'turso' | 'local'
}

export type AuthorSummary = {
  email: string
  name: string
  bio: string
  postCount: number
  totalLikes: number
  totalBookmarks: number
  totalViews: number
  latestAt: number
  latestPostId: string
  latestTitle: string
  categories: CategoryId[]
}

export type ActivityItem = {
  id: string
  kind: 'publish' | 'like' | 'bookmark' | 'comment' | 'submission'
  postId: string
  postTitle: string
  actor: string
  detail: string
  createdAt: number
}

export type SubmissionItem = {
  id: string
  postId: string
  postTitle: string
  authorEmail: string
  senderName: string
  senderEmail: string
  subject: string
  message: string
  smtpSent: boolean
  createdAt: number
}

export type SiteConfig = {
  brand: string
  subtitle: string
  heroHeadline: string
  heroEyebrow: string
  announcements: string[]
  footer: string
  allowPublish: boolean
  allowComments: boolean
  enableBlindBox: boolean
}

export type GachaCollectionItem = { figureId: number; count: number; firstAt: number; lastAt: number }
export type GachaModelMeta = { figureId: number; filename: string; size: number; updatedAt: number }
export type GachaState = {
  enabled: boolean
  tickets: number
  dailyDrawn: number
  dailyEarned: number
  dailyLimit: number
  browseSec: number
  browseTarget: number
  totalUnlocked: number
  totalCatalog: number
  modelIds: number[]
  collection: GachaCollectionItem[]
}

export type AdminComment = {
  id: string
  postId: string
  postTitle: string
  authorName: string
  authorEmail: string
  content: string
  createdAt: number
}

export type AdminUser = {
  id: string
  username: string
  displayName: string
  role: 'super' | 'editor'
  active?: boolean
  createdAt?: number
}

export type AdminOverview = {
  me: AdminUser
  site: SiteConfig
  stats: Omit<Stats, 'byCategory'>
  admins: AdminUser[]
  posts: Post[]
  comments: AdminComment[]
  submissions: SubmissionItem[]
}

export class ApiError extends Error {
  fields?: Record<string, string>
  constructor(message: string, fields?: Record<string, string>) {
    super(message)
    this.fields = fields
  }
}

function getClientId(): string {
  try {
    let id = localStorage.getItem('cogrel:cid')
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36)
      localStorage.setItem('cogrel:cid', id)
    }
    return id
  } catch {
    return 'anon'
  }
}

function getActorName(): string {
  try {
    const raw = localStorage.getItem('dxh:profile')
    if (!raw) return ''
    return JSON.parse(raw)?.name || ''
  } catch {
    return ''
  }
}

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers || {})
  headers.set('x-client-id', getClientId())
  const actor = getActorName()
  if (actor) headers.set('x-actor-name', encodeURIComponent(actor))
  let res: Response
  try {
    res = await fetch(url, { ...init, headers })
  } catch {
    throw new ApiError('网络连接失败，请检查网络后重试')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(data.error || '请求失败，请稍后再试', data.fields)
  return data as T
}

export const api = {
  site: () => req<SiteConfig>('/api/site'),
  stats: () => req<Stats>('/api/stats'),
  activity: () => req<{ items: ActivityItem[] }>('/api/activity'),
  authors: () => req<{ items: AuthorSummary[] }>('/api/authors'),
  inbox: (email: string, ids: string[]) => {
    const s = new URLSearchParams()
    if (email) s.set('email', email)
    if (ids.length) s.set('ids', ids.join(','))
    return req<{ submissions: SubmissionItem[]; activities: ActivityItem[] }>(`/api/inbox?${s}`)
  },
  list: (p: { category?: string; type?: string; q?: string; sort?: string; offset?: number; limit?: number; ids?: string[]; bookmarked?: boolean; authorEmail?: string }) => {
    const s = new URLSearchParams()
    Object.entries(p).forEach(([k, v]) => {
      if (v === undefined || v === '' || v === null || v === false) return
      s.set(k, Array.isArray(v) ? v.join(',') : v === true ? '1' : String(v))
    })
    return req<{ items: Post[]; total: number }>(`/api/posts?${s}`)
  },
  get: (id: string) => req<Post>(`/api/posts/${encodeURIComponent(id)}`),
  create: (form: FormData) => req<{ id: string; token: string; earnedTicket?: boolean }>('/api/posts', { method: 'POST', body: form }),
  gacha: {
    state: () => req<GachaState>('/api/gacha/state'),
    heartbeat: () => req<{ enabled: boolean; awarded: boolean; tickets?: number; dailyDrawn?: number; dailyLimit?: number; browseSec?: number; browseTarget?: number }>('/api/gacha/heartbeat', { method: 'POST' }),
    draw: (packId: string) =>
      req<{ figureId: number; rarity: string; isNew: boolean; count: number; packId: string; state: GachaState }>('/api/gacha/draw', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ packId }),
      }),
  },
  like: (id: string) => req<{ liked: boolean; likes: number }>(`/api/posts/${id}/like`, { method: 'POST' }),
  bookmark: (id: string) => req<{ bookmarked: boolean; bookmarks: number }>(`/api/posts/${id}/bookmark`, { method: 'POST' }),
  comment: (id: string, body: { authorName: string; authorEmail?: string; content: string }) =>
    req<CommentItem>(`/api/posts/${id}/comments`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  submit: (id: string, body: { senderName: string; senderEmail: string; subject: string; message: string }) =>
    req<{ id: string; smtpSent: boolean; smtpError?: string; authorEmail: string; mailtoUrl: string; createdAt: number }>(
      `/api/posts/${id}/submit`,
      { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) },
    ),
  remove: (id: string, token: string) =>
    req<{ ok: true }>(`/api/posts/${id}`, { method: 'DELETE', headers: { 'x-manage-token': token } }),
  admin: {
    login: (username: string, password: string) =>
      req<{ token: string; expiresAt: number; user: AdminUser }>('/api/admin/login', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username, password }),
      }),
    logout: (token: string) =>
      req<{ ok: true }>('/api/admin/logout', { method: 'POST', headers: { 'x-admin-token': token } }),
    overview: (token: string) =>
      req<AdminOverview>('/api/admin/overview', { headers: { 'x-admin-token': token } }),
    updateSite: (token: string, site: Partial<SiteConfig>) =>
      req<SiteConfig>('/api/admin/site', {
        method: 'PUT', headers: { 'x-admin-token': token, 'content-type': 'application/json' }, body: JSON.stringify(site),
      }),
    updatePost: (token: string, id: string, patch: { title?: string; content?: string; category?: string; type?: string; pinned?: boolean }) =>
      req<{ ok: true }>(`/api/admin/posts/${encodeURIComponent(id)}`, {
        method: 'PATCH', headers: { 'x-admin-token': token, 'content-type': 'application/json' }, body: JSON.stringify(patch),
      }),
    deletePost: (token: string, id: string) =>
      req<{ ok: true }>(`/api/admin/posts/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'x-admin-token': token } }),
    deleteComment: (token: string, id: string) =>
      req<{ ok: true }>(`/api/admin/comments/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'x-admin-token': token } }),
    deleteSubmission: (token: string, id: string) =>
      req<{ ok: true }>(`/api/admin/submissions/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'x-admin-token': token } }),
    createUser: (token: string, body: { username: string; displayName: string; password: string; role: 'super' | 'editor' }) =>
      req<AdminUser>('/api/admin/users', {
        method: 'POST', headers: { 'x-admin-token': token, 'content-type': 'application/json' }, body: JSON.stringify(body),
      }),
    updateUser: (token: string, id: string, patch: { role?: 'super' | 'editor'; active?: boolean; password?: string }) =>
      req<{ ok: true }>(`/api/admin/users/${encodeURIComponent(id)}`, {
        method: 'PATCH', headers: { 'x-admin-token': token, 'content-type': 'application/json' }, body: JSON.stringify(patch),
      }),
    deleteUser: (token: string, id: string) =>
      req<{ ok: true }>(`/api/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'x-admin-token': token } }),
    changePassword: (token: string, currentPassword: string, newPassword: string) =>
      req<{ ok: true }>('/api/admin/password', {
        method: 'POST', headers: { 'x-admin-token': token, 'content-type': 'application/json' }, body: JSON.stringify({ currentPassword, newPassword }),
      }),
    exportData: (token: string) =>
      req<Record<string, unknown>>('/api/admin/export', { headers: { 'x-admin-token': token } }),
    listModels: (token: string) =>
      req<{ items: GachaModelMeta[] }>('/api/admin/figure-models', { headers: { 'x-admin-token': token } }),
    uploadModel: (token: string, figureId: number, file: File) => {
      const fd = new FormData()
      fd.append('model', file)
      return req<{ ok: true; figureId: number; filename: string; size: number; updatedAt: number }>(
        `/api/admin/figure-models/${figureId}`,
        { method: 'POST', headers: { 'x-admin-token': token }, body: fd },
      )
    },
    deleteModel: (token: string, figureId: number) =>
      req<{ ok: true }>(`/api/admin/figure-models/${figureId}`, { method: 'DELETE', headers: { 'x-admin-token': token } }),
  },
}

export function timeAgo(ts: number) {
  const s = Math.max(1, Math.floor((Date.now() - ts) / 1000))
  if (s < 60) return '刚刚'
  if (s < 3600) return `${Math.floor(s / 60)} 分钟前`
  if (s < 86400) return `${Math.floor(s / 3600)} 小时前`
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} 天前`
  return new Date(ts).toLocaleDateString('zh-CN')
}

export const compact = (n: number) => (n >= 10000 ? `${(n / 10000).toFixed(1)}万` : String(n))
