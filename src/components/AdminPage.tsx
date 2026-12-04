import { useCallback, useEffect, useState } from 'react'
import {
  ShieldCheck, Lock, LogOut, Download, Save, Pin, Trash2, Edit3, Search, Box, Upload,
  FileText, MessageSquare, Mail, Settings, KeyRound, Eye, Heart, Bookmark, Users, Globe, Check, X, UserPlus, UserCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { api, compact, timeAgo, type AdminOverview, type AdminUser, type GachaModelMeta, type Post, type SiteConfig } from '../lib/api'
import { ALL_FIGURES, RARITY_META, SP_FIGURES } from '../data/figures'
import { CATEGORIES, catOf, type CategoryId } from '../lib/constants'
import { useApp } from '../lib/ctx'
import { go } from '../lib/store'
import { ModalShell } from './ModalShell'

const TOKEN_KEY = 'cogrel:admin_token'

export function AdminPage() {
  const { bumpRefresh } = useApp()
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) || '')
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)

  const [data, setData] = useState<AdminOverview | null>(null)
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState<'site' | 'models' | 'posts' | 'comments' | 'submissions' | 'security'>('site')

  // Custom 3D .glb figure models state (for SP & any of the 500 figures)
  const [models, setModels] = useState<GachaModelMeta[]>([])
  const [modelQuery, setModelQuery] = useState('')
  const [modelScope, setModelScope] = useState<'sp' | 'all'>('sp')
  const [uploadingId, setUploadingId] = useState<number | null>(null)

  // New admin user creation state
  const [newAdmUser, setNewAdmUser] = useState('')
  const [newAdmName, setNewAdmName] = useState('')
  const [newAdmPass, setNewAdmPass] = useState('')
  const [newAdmRole, setNewAdmRole] = useState<'editor' | 'super'>('editor')
  const [addingAdm, setAddingAdm] = useState(false)

  // Site settings form state
  const [siteForm, setSiteForm] = useState<SiteConfig | null>(null)
  const [annText, setAnnText] = useState('')
  const [savingSite, setSavingSite] = useState(false)

  // Posts filter & edit modal state
  const [postQuery, setPostQuery] = useState('')
  const [editingPost, setEditingPost] = useState<Post | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editCategory, setEditCategory] = useState<CategoryId>('culture')
  const [editContent, setEditContent] = useState('')
  const [savingPost, setSavingPost] = useState(false)

  // Password change state
  const [curPass, setCurPass] = useState('')
  const [newPass, setNewPass] = useState('')
  const [passBusy, setPassBusy] = useState(false)

  const load = useCallback(async (tk: string) => {
    if (!tk) return
    setLoading(true)
    try {
      const [res, modRes] = await Promise.all([
        api.admin.overview(tk),
        api.admin.listModels(tk).catch(() => ({ items: [] as GachaModelMeta[] })),
      ])
      setData(res)
      setModels(modRes.items)
      setSiteForm(res.site)
      setAnnText((res.site.announcements || []).join('\n'))
      if (res.me.role !== 'super') setTab((cur) => (cur === 'site' || cur === 'models' ? 'posts' : cur))
    } catch (e) {
      sessionStorage.removeItem(TOKEN_KEY)
      setToken('')
      setData(null)
      toast.error((e as Error).message || '管理员会话已过期，请重新登录')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (token) load(token)
  }, [token, load])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password.trim()) { toast.error('请输入管理员口令'); return }
    setLoginBusy(true)
    try {
      const res = await api.admin.login(username.trim() || 'admin', password)
      sessionStorage.setItem(TOKEN_KEY, res.token)
      setToken(res.token)
      setPassword('')
      toast.success(`欢迎回来，${res.user.displayName}（${res.user.role === 'super' ? '超级管理员' : '内容管理员'}）`)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setLoginBusy(false)
    }
  }

  const handleLogout = async () => {
    try { if (token) await api.admin.logout(token) } catch {}
    sessionStorage.removeItem(TOKEN_KEY)
    setToken('')
    setData(null)
    toast.success('已安全退出管理员模式')
  }

  const handleSaveSite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!siteForm) return
    setSavingSite(true)
    try {
      const announcements = annText.split('\n').map((s) => s.trim()).filter(Boolean)
      const updated = await api.admin.updateSite(token, { ...siteForm, announcements })
      setSiteForm(updated)
      setAnnText(updated.announcements.join('\n'))
      bumpRefresh()
      toast.success('站点配置已保存，全站立即生效！')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSavingSite(false)
    }
  }

  const togglePin = async (p: Post) => {
    try {
      await api.admin.updatePost(token, p.id, { pinned: !p.pinned })
      toast.success(p.pinned ? '已取消置顶' : '已置顶至作品集广场首位')
      await load(token)
      bumpRefresh()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const openEdit = (p: Post) => {
    setEditingPost(p)
    setEditTitle(p.title)
    setEditCategory(p.category)
    setEditContent(p.content || p.summary)
  }

  const saveEditPost = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingPost) return
    setSavingPost(true)
    try {
      await api.admin.updatePost(token, editingPost.id, {
        title: editTitle,
        category: editCategory,
        content: editContent,
      })
      toast.success('作品内容已更新')
      setEditingPost(null)
      await load(token)
      bumpRefresh()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSavingPost(false)
    }
  }

  const removePost = async (p: Post) => {
    try {
      await api.admin.deletePost(token, p.id)
      toast.success(`已删除《${p.title}》`)
      await load(token)
      bumpRefresh()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const removeComment = async (id: string) => {
    try {
      await api.admin.deleteComment(token, id)
      toast.success('评论已删除')
      await load(token)
      bumpRefresh()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const removeSubmission = async (id: string) => {
    try {
      await api.admin.deleteSubmission(token, id)
      toast.success('投稿记录已删除')
      await load(token)
      bumpRefresh()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const handleExport = async () => {
    try {
      const dump = await api.admin.exportData(token)
      const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `cogrel-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('全站数据备份已导出为 JSON')
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPass.length < 6) { toast.error('新口令至少 6 位'); return }
    setPassBusy(true)
    try {
      await api.admin.changePassword(token, curPass, newPass)
      setCurPass(''); setNewPass('')
      toast.success('管理员口令修改成功，请妥善保管！')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setPassBusy(false)
    }
  }

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newAdmUser.trim() || newAdmPass.length < 6) {
      toast.error('请填写 3 位以上英文/数字账号和 6 位以上初始口令')
      return
    }
    setAddingAdm(true)
    try {
      await api.admin.createUser(token, {
        username: newAdmUser.trim(),
        displayName: newAdmName.trim() || newAdmUser.trim(),
        password: newAdmPass,
        role: newAdmRole,
      })
      toast.success(`新管理员「${newAdmName.trim() || newAdmUser.trim()}」已添加！`)
      setNewAdmUser(''); setNewAdmName(''); setNewAdmPass(''); setNewAdmRole('editor')
      await load(token)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setAddingAdm(false)
    }
  }

  const toggleAdminActive = async (u: AdminUser) => {
    try {
      await api.admin.updateUser(token, u.id, { active: !u.active })
      toast.success(u.active ? `已停用管理员 ${u.displayName}` : `已重新启用 ${u.displayName}`)
      await load(token)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const toggleAdminRole = async (u: AdminUser) => {
    const nextRole = u.role === 'super' ? 'editor' : 'super'
    try {
      await api.admin.updateUser(token, u.id, { role: nextRole })
      toast.success(`${u.displayName} 已调整为${nextRole === 'super' ? '超级管理员' : '内容管理员'}`)
      await load(token)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const removeAdminUser = async (u: AdminUser) => {
    try {
      await api.admin.deleteUser(token, u.id)
      toast.success(`已移除管理员 ${u.displayName}`)
      await load(token)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const handleUploadModel = async (figureId: number, file: File | undefined) => {
    if (!file) return
    setUploadingId(figureId)
    try {
      await api.admin.uploadModel(token, figureId, file)
      toast.success(`已为 #${String(figureId).padStart(3, '0')} 绑定真实 3D .glb 手办模型！`)
      await load(token)
      bumpRefresh()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setUploadingId(null)
    }
  }

  const handleDeleteModel = async (figureId: number) => {
    try {
      await api.admin.deleteModel(token, figureId)
      toast.success('已移除该角色的自定义 .glb 模型（已自动切回 2D 立绘水晶底座）')
      await load(token)
      bumpRefresh()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  // Login Gate
  if (!token) {
    return (
      <section className="mx-auto flex min-h-[72dvh] max-w-[460px] items-center justify-center py-10">
        <form onSubmit={handleLogin} className="glass w-full rounded-[28px] p-7 shadow-[var(--shadow-lift)]">
          <div className="flex items-center gap-3">
            <span className="brand-gradient grid size-11 place-items-center rounded-2xl text-white shadow-md">
              <ShieldCheck className="size-5" />
            </span>
            <div>
              <h1 className="font-display text-[24px] font-bold text-ink">Cogrel 管理后台</h1>
              <p className="text-[12.5px] text-mute">多管理员分权 · 站点配置 · 内容与真实数据管理</p>
            </div>
          </div>

          <div className="mt-6 space-y-3.5">
            <div>
              <label className="mb-1.5 block text-[12.5px] font-semibold text-ink">管理员账号</label>
              <div className="relative">
                <UserCheck className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#5a7794]" />
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="默认主站长账号：admin"
                  className="h-11 w-full rounded-xl border border-white/70 bg-white/80 pl-10 pr-3.5 text-[14px] text-[#0b1f33] outline-none focus:border-east"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-[12.5px] font-semibold text-ink">管理员口令</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#5a7794]" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请输入管理员口令"
                  autoFocus
                  className="h-11 w-full rounded-xl border border-white/70 bg-white/80 pl-10 pr-3.5 text-[14px] text-[#0b1f33] outline-none focus:border-east"
                />
              </div>
            </div>
            <p className="text-[12px] text-mute">
              首次主站长账号 <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono font-semibold text-[#0b1f33]">admin</code>，默认口令 <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono font-semibold text-[#0b1f33]">cogrel2026</code>（可在后台修改并添加更多管理员）。
            </p>
          </div>

          <button
            type="submit"
            disabled={loginBusy}
            className="press brand-gradient mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[14px] font-semibold text-white shadow-md hover:brightness-105"
          >
            <ShieldCheck className="size-4" /> {loginBusy ? '验证中...' : '解锁管理权限'}
          </button>
        </form>
      </section>
    )
  }

  const isSuper = data?.me.role === 'super'

  const filteredPosts = (data?.posts || []).filter((p) => {
    const k = postQuery.trim().toLowerCase()
    if (!k) return true
    return p.title.toLowerCase().includes(k) || p.author.name.toLowerCase().includes(k) || (p.author.email || '').toLowerCase().includes(k)
  })

  return (
    <section className="mx-auto max-w-[1280px] space-y-5 pb-16 pt-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="brand-gradient grid size-11 place-items-center rounded-2xl text-white shadow-md">
            <ShieldCheck className="size-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-[28px] font-bold text-ink sm:text-[32px]">Cogrel 管理员控制台</h1>
              {data?.me && (
                <span className="rounded-full bg-white/75 px-3 py-0.5 text-[12px] font-semibold text-[#0b1f33] ring-1 ring-white">
                  {data.me.displayName}（@{data.me.username} · {isSuper ? '超级管理员' : '内容管理员'}）
                </span>
              )}
            </div>
            <p className="text-[13px] text-mute">
              {isSuper
                ? '拥有全站配置修改、多管理员授权、作品置顶编辑删除、评论审核、投稿监控与数据导出权限'
                : '当前为内容管理员权限：可管理作品（置顶/编辑/删除）、审核评论与查看投稿记录'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isSuper && (
            <button type="button" onClick={handleExport} className="press glass-soft inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold text-ink hover:bg-white/60">
              <Download className="size-3.5 text-east" /> 导出全站数据 JSON
            </button>
          )}
          <button type="button" onClick={handleLogout} className="press glass-soft inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold text-coral hover:bg-white/60">
            <LogOut className="size-3.5" /> 退出管理
          </button>
        </div>
      </div>

      {/* Live Stats Overview */}
      {data && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {[
            { label: '作品总数', v: data.stats.total, icon: FileText, color: '#0284c7' },
            { label: '活跃作者', v: data.stats.authors, icon: Users, color: '#0d9488' },
            { label: '总浏览量', v: data.stats.views, icon: Eye, color: '#0891b2' },
            { label: '真实点赞', v: data.stats.likes, icon: Heart, color: '#e15a47' },
            { label: '真实收藏', v: data.stats.bookmarks, icon: Bookmark, color: '#2563eb' },
            { label: '评论总数', v: data.stats.comments, icon: MessageSquare, color: '#7c3aed' },
            { label: '投稿信件', v: data.stats.submissions, icon: Mail, color: '#0369a1' },
          ].map((k) => (
            <div key={k.label} className="glass rounded-2xl p-3.5">
              <div className="flex items-center justify-between text-[11.5px] text-mute">
                <span>{k.label}</span>
                <k.icon className="size-3.5" style={{ color: k.color }} />
              </div>
              <p className="mt-1.5 text-[22px] font-bold tabular-nums text-ink">{compact(k.v)}</p>
            </div>
          ))}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="glass-soft inline-flex flex-wrap items-center gap-1 rounded-2xl p-1 sm:rounded-full">
        {([
          ...(isSuper ? [['site', Settings, '站点修改与开关'] as const, ['models', Box, `SP 3D 模型 (${models.length})`] as const] : []),
          ['posts', FileText, `作品管理 (${data?.posts.length ?? 0})`] as const,
          ['comments', MessageSquare, `评论审核 (${data?.comments.length ?? 0})`] as const,
          ['submissions', Mail, `投稿日志 (${data?.submissions.length ?? 0})`] as const,
          ['security', KeyRound, isSuper ? `管理员与安全 (${data?.admins.length ?? 1})` : '密码与安全'] as const,
        ]).map(([id, Icon, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`press inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${
              tab === id ? 'bg-[#0b1f33] text-white shadow-sm' : 'text-ink-2 hover:bg-white/40 hover:text-ink'
            }`}
          >
            <Icon className="size-3.5" /> {label}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <div className="glass h-60 animate-pulse rounded-[26px]" />
      ) : (
        <>
          {/* Tab 1: Live Site Settings */}
          {tab === 'site' && siteForm && (
            <form onSubmit={handleSaveSite} className="glass space-y-4 rounded-[26px] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/50 pb-3">
                <div>
                  <h2 className="text-[17px] font-bold text-ink">实时修改网站信息与权限开关</h2>
                  <p className="text-[12.5px] text-mute">保存后立即同步到全站首页、标题栏、公告栏与权限校验，无需重启服务。</p>
                </div>
                <button type="submit" disabled={savingSite} className="press brand-gradient inline-flex h-9 items-center gap-1.5 rounded-full px-5 text-[13px] font-semibold text-white shadow">
                  <Save className="size-3.5" /> {savingSite ? '保存中...' : '保存并立即生效'}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[12.5px] font-semibold text-ink">网站名称（Brand）</span>
                  <input value={siteForm.brand} onChange={(e) => setSiteForm({ ...siteForm, brand: e.target.value })}
                    className="h-10 w-full rounded-xl border border-white/70 bg-white/80 px-3 text-[14px] text-[#0b1f33] outline-none focus:border-east" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12.5px] font-semibold text-ink">网站副标题</span>
                  <input value={siteForm.subtitle} onChange={(e) => setSiteForm({ ...siteForm, subtitle: e.target.value })}
                    className="h-10 w-full rounded-xl border border-white/70 bg-white/80 px-3 text-[14px] text-[#0b1f33] outline-none focus:border-east" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12.5px] font-semibold text-ink">首页主视觉大标题</span>
                  <input value={siteForm.heroHeadline} onChange={(e) => setSiteForm({ ...siteForm, heroHeadline: e.target.value })}
                    className="h-10 w-full rounded-xl border border-white/70 bg-white/80 px-3 text-[14px] text-[#0b1f33] outline-none focus:border-east" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12.5px] font-semibold text-ink">顶部小标签文案</span>
                  <input value={siteForm.heroEyebrow} onChange={(e) => setSiteForm({ ...siteForm, heroEyebrow: e.target.value })}
                    className="h-10 w-full rounded-xl border border-white/70 bg-white/80 px-3 text-[14px] text-[#0b1f33] outline-none focus:border-east" />
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-[12.5px] font-semibold text-ink">顶部滚动公告栏（每行一条公告）</span>
                <textarea rows={3} value={annText} onChange={(e) => setAnnText(e.target.value)}
                  className="w-full rounded-xl border border-white/70 bg-white/80 p-3 text-[13.5px] leading-relaxed text-[#0b1f33] outline-none focus:border-east" />
              </label>

              <label className="block">
                <span className="mb-1 block text-[12.5px] font-semibold text-ink">页脚版权与简介文字</span>
                <input value={siteForm.footer} onChange={(e) => setSiteForm({ ...siteForm, footer: e.target.value })}
                  className="h-10 w-full rounded-xl border border-white/70 bg-white/80 px-3 text-[14px] text-[#0b1f33] outline-none focus:border-east" />
              </label>

              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-white/65 px-4 py-3 ring-1 ring-white/80">
                  <div>
                    <span className="block text-[13.5px] font-semibold text-[#0b1f33]">开放全员公开发布</span>
                    <span className="block text-[12px] text-[#5a7794]">关闭后，普通访客将暂时无法发布新作品</span>
                  </div>
                  <input type="checkbox" checked={siteForm.allowPublish} onChange={(e) => setSiteForm({ ...siteForm, allowPublish: e.target.checked })} className="size-5 accent-east" />
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-white/65 px-4 py-3 ring-1 ring-white/80">
                  <div>
                    <span className="block text-[13.5px] font-semibold text-[#0b1f33]">开放读者评论交流</span>
                    <span className="block text-[12px] text-[#5a7794]">关闭后，作品详情页将暂停新增评论</span>
                  </div>
                  <input type="checkbox" checked={siteForm.allowComments} onChange={(e) => setSiteForm({ ...siteForm, allowComments: e.target.checked })} className="size-5 accent-east" />
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-gradient-to-r from-sky-50/85 to-cyan-50/85 px-4 py-3.5 ring-1 ring-sky-400/40 sm:col-span-2">
                  <div>
                    <span className="block text-[13.5px] font-bold text-[#0b1f33]">🎁 开启潮玩盲盒抽卡功能（想开就开，想关就关）</span>
                    <span className="block text-[12px] text-[#5a7794]">开启后：发 1 篇文章 +1 抽、浏览满 3 分钟 +1 抽（每日上限 30 抽，共 500 款原创公仔）；关闭后全站侧边栏立即隐藏该功能，已收集图鉴永久保留。</span>
                  </div>
                  <input type="checkbox" checked={siteForm.enableBlindBox !== false} onChange={(e) => setSiteForm({ ...siteForm, enableBlindBox: e.target.checked })} className="size-5 shrink-0 accent-east" />
                </label>
              </div>
            </form>
          )}

          {/* Tab 1.5: SP & Custom 3D .glb Figurine Model Manager */}
          {tab === 'models' && isSuper && (() => {
            const modelMap = new Map(models.map((m) => [m.figureId, m]))
            const pool = modelScope === 'sp' ? SP_FIGURES : ALL_FIGURES
            const filteredFigs = pool.filter((f) => {
              const k = modelQuery.trim().toLowerCase()
              if (!k) return true
              return f.name.toLowerCase().includes(k) || f.alias.toLowerCase().includes(k) || f.code.includes(k)
            })
            return (
              <div className="glass space-y-4 rounded-[26px] p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/50 pb-3.5">
                  <div>
                    <h2 className="flex items-center gap-2 text-[17px] font-bold text-ink">
                      <Box className="size-4.5 text-east" /> SP 至尊限定 30 席 & 真 3D 手办模型管理（.glb）
                    </h2>
                    <p className="mt-0.5 text-[12.5px] text-mute">
                      可用腾讯混元 3D / Tripo3D 免费额度或 Blender 导出 <code className="rounded bg-white/70 px-1 font-mono text-[#0b1f33]">.glb</code> 模型（≤10MB）直接上传；上传后抽到该角色即展示真 3D 雕塑旋转手办，未上传时自动展示 2D 立绘光栅水晶场景。
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-full bg-white/70 p-0.5 text-[12px] font-semibold">
                      <button type="button" onClick={() => setModelScope('sp')} className={`press rounded-full px-3 py-1 ${modelScope === 'sp' ? 'bg-[#0b1f33] text-white' : 'text-[#284663]'}`}>
                        SP 限定 (30)
                      </button>
                      <button type="button" onClick={() => setModelScope('all')} className={`press rounded-full px-3 py-1 ${modelScope === 'all' ? 'bg-[#0b1f33] text-white' : 'text-[#284663]'}`}>
                        全部 500 位
                      </button>
                    </div>
                    <div className="relative flex h-9 items-center rounded-full bg-white/80 px-3">
                      <Search className="size-3.5 text-[#5a7794]" />
                      <input value={modelQuery} onChange={(e) => setModelQuery(e.target.value)} placeholder="搜索人物或编号..." className="ml-2 w-[150px] bg-transparent text-[13px] text-[#0b1f33] outline-none" />
                    </div>
                  </div>
                </div>

                <div className="grid max-h-[58dvh] grid-cols-1 gap-2.5 overflow-y-auto pr-1 md:grid-cols-2">
                  {filteredFigs.slice(0, 80).map((f) => {
                    const bound = modelMap.get(f.id)
                    return (
                      <div key={f.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white/78 px-4 py-3 text-[#0b1f33] ring-1 ring-white">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11.5px] font-bold text-[#5a7794]">{f.code}</span>
                            <span className="rounded-full px-2 py-0.5 text-[10.5px] font-bold text-white" style={{ background: RARITY_META[f.rarity].bg }}>{f.rarity}</span>
                            <span className="truncate text-[14px] font-bold">{f.name}</span>
                          </div>
                          <p className="mt-0.5 truncate text-[11.5px] text-[#5a7794]">
                            {bound ? `✅ 已绑定 3D 模型：${bound.filename} (${(bound.size / 1024).toFixed(0)} KB)` : `${f.categoryLabel} · ${f.alias}（当前：2D 立绘光栅水晶底座）`}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <label className="press inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-east px-3 text-[12px] font-semibold text-white hover:brightness-105">
                            <Upload className="size-3" /> {uploadingId === f.id ? '上传中...' : bound ? '替换 .glb' : '上传 .glb'}
                            <input
                              type="file"
                              accept=".glb,model/gltf-binary"
                              className="hidden"
                              disabled={uploadingId === f.id}
                              onChange={(e) => { handleUploadModel(f.id, e.target.files?.[0]); e.target.value = '' }}
                            />
                          </label>
                          {bound && (
                            <button type="button" onClick={() => handleDeleteModel(f.id)} className="press grid size-8 place-items-center rounded-full bg-white text-coral ring-1 ring-coral/25 hover:bg-coral hover:text-white">
                              <Trash2 className="size-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })()}

          {/* Tab 2: Posts Manager */}
          {tab === 'posts' && (
            <div className="glass space-y-4 rounded-[26px] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[17px] font-bold text-ink">全部公开作品管理（置顶 / 编辑 / 删除）</h2>
                <div className="relative flex h-9 w-full items-center rounded-full bg-white/75 px-3 sm:w-[260px]">
                  <Search className="size-4 text-[#5a7794]" />
                  <input value={postQuery} onChange={(e) => setPostQuery(e.target.value)} placeholder="搜索标题、作者或邮箱"
                    className="ml-2 w-full bg-transparent text-[13px] text-[#0b1f33] outline-none" />
                </div>
              </div>

              <div className="space-y-2.5">
                {filteredPosts.map((p) => {
                  const cat = catOf(p.category)
                  return (
                    <div key={p.id} className="flex flex-col gap-3 rounded-2xl bg-white/75 p-4 text-[#0b1f33] ring-1 ring-white/85 md:flex-row md:items-center md:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {p.pinned && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                              <Pin className="size-3" /> 置顶精选
                            </span>
                          )}
                          <span className="rounded-full bg-sky-500/12 px-2 py-0.5 text-[11px] font-semibold text-east">{cat.label}</span>
                          <button type="button" onClick={() => go(`/post/${p.id}`)} className="truncate text-left text-[15px] font-bold text-[#0b1f33] hover:text-east">
                            {p.title}
                          </button>
                        </div>
                        <p className="mt-1 text-[12px] text-[#5a7794]">
                          作者：{p.author.name}（{p.author.email}） · {timeAgo(p.createdAt)} · 浏览 {p.views} · 赞 {p.likes} · 藏 {p.bookmarks}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button type="button" onClick={() => togglePin(p)}
                          className={`press inline-flex h-8 items-center gap-1 rounded-full px-3 text-[12px] font-semibold ${p.pinned ? 'bg-amber-500 text-white' : 'bg-white text-[#284663] ring-1 ring-sky-900/10 hover:bg-sky-50'}`}>
                          <Pin className="size-3" /> {p.pinned ? '取消置顶' : '置顶'}
                        </button>
                        <button type="button" onClick={() => openEdit(p)}
                          className="press inline-flex h-8 items-center gap-1 rounded-full bg-white px-3 text-[12px] font-semibold text-east ring-1 ring-sky-900/10 hover:bg-sky-50">
                          <Edit3 className="size-3" /> 编辑
                        </button>
                        <button type="button" onClick={() => removePost(p)}
                          className="press inline-flex h-8 items-center gap-1 rounded-full bg-white px-3 text-[12px] font-semibold text-coral ring-1 ring-coral/25 hover:bg-coral hover:text-white">
                          <Trash2 className="size-3" /> 删除
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Tab 3: Comments Moderation */}
          {tab === 'comments' && (
            <div className="glass space-y-3 rounded-[26px] p-5 sm:p-6">
              <h2 className="text-[17px] font-bold text-ink">全站评论审核与管理</h2>
              {!data?.comments.length ? (
                <p className="py-10 text-center text-[13.5px] text-mute">暂无评论数据</p>
              ) : (
                data.comments.map((c) => (
                  <div key={c.id} className="flex items-start justify-between gap-3 rounded-2xl bg-white/75 p-4 text-[#0b1f33] ring-1 ring-white/85">
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] text-[#5a7794]">
                        <b className="text-[#0b1f33]">{c.authorName}</b> 评论了 <span className="font-medium text-east">《{c.postTitle}》</span> · {timeAgo(c.createdAt)}
                      </p>
                      <p className="mt-1.5 text-[14px] text-[#284663]">{c.content}</p>
                    </div>
                    <button type="button" onClick={() => removeComment(c.id)} className="press inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-white px-3 text-[12px] font-semibold text-coral ring-1 ring-coral/25 hover:bg-coral hover:text-white">
                      <Trash2 className="size-3" /> 删除
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Tab 4: Submissions Log */}
          {tab === 'submissions' && (
            <div className="glass space-y-3 rounded-[26px] p-5 sm:p-6">
              <h2 className="text-[17px] font-bold text-ink">全站投稿与邮件直投记录</h2>
              {!data?.submissions.length ? (
                <p className="py-10 text-center text-[13.5px] text-mute">暂无投稿记录</p>
              ) : (
                data.submissions.map((s) => (
                  <div key={s.id} className="rounded-2xl bg-white/75 p-4 text-[#0b1f33] ring-1 ring-white/85">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[14.5px] font-bold">{s.subject}</p>
                        <p className="mt-0.5 text-[12px] text-[#5a7794]">
                          寄件人：{s.senderName}（{s.senderEmail}） → 收件作者：{s.authorEmail} · 作品《{s.postTitle}》 · {timeAgo(s.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-jade/12 px-2.5 py-0.5 text-[11px] font-semibold text-jade">
                          {s.smtpSent ? 'SMTP 已发真实邮件' : '已送达站内收件箱'}
                        </span>
                        <button type="button" onClick={() => removeSubmission(s.id)} className="press grid size-7 place-items-center rounded-full text-coral hover:bg-coral/12">
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap rounded-xl bg-sky-50/70 p-3 text-[13px] text-[#284663]">{s.message}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Tab 5: Multi-Admin Team + Security & Public Domain Deployment */}
          {tab === 'security' && (
            <div className="space-y-5">
              {isSuper && (
                <div className="glass space-y-4 rounded-[26px] p-6">
                  <div>
                    <h2 className="flex items-center gap-2 text-[17px] font-bold text-ink">
                      <UserPlus className="size-4.5 text-east" /> 添加与管理站内管理员（支持多管理员分权）
                    </h2>
                    <p className="mt-0.5 text-[12.5px] text-mute">
                      随时添加协管伙伴并随时停用或移除：「内容管理员」可管文章、评论与投稿；「超级管理员」拥有全站最高权限。
                    </p>
                  </div>

                  {/* Add Admin Form */}
                  <form onSubmit={handleAddAdmin} className="grid grid-cols-1 gap-2.5 rounded-2xl bg-white/65 p-4 ring-1 ring-white/85 sm:grid-cols-2 lg:grid-cols-5">
                    <input value={newAdmUser} onChange={(e) => setNewAdmUser(e.target.value)} placeholder="登录账号（如 alice）"
                      className="h-10 rounded-xl border border-sky-900/12 bg-white px-3 text-[13.5px] text-[#0b1f33] outline-none focus:border-east" />
                    <input value={newAdmName} onChange={(e) => setNewAdmName(e.target.value)} placeholder="显示昵称（如 运营小助手）"
                      className="h-10 rounded-xl border border-sky-900/12 bg-white px-3 text-[13.5px] text-[#0b1f33] outline-none focus:border-east" />
                    <input type="password" value={newAdmPass} onChange={(e) => setNewAdmPass(e.target.value)} placeholder="初始口令（≥6 位）"
                      className="h-10 rounded-xl border border-sky-900/12 bg-white px-3 text-[13.5px] text-[#0b1f33] outline-none focus:border-east" />
                    <select value={newAdmRole} onChange={(e) => setNewAdmRole(e.target.value as 'editor' | 'super')}
                      className="h-10 rounded-xl border border-sky-900/12 bg-white px-3 text-[13.5px] text-[#0b1f33] outline-none focus:border-east">
                      <option value="editor">内容管理员（管内容/评论）</option>
                      <option value="super">超级管理员（全部权限）</option>
                    </select>
                    <button type="submit" disabled={addingAdm} className="press brand-gradient inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-[13px] font-semibold text-white shadow">
                      <UserPlus className="size-4" /> {addingAdm ? '添加中...' : '添加管理员'}
                    </button>
                  </form>

                  {/* Admin Roster */}
                  <div className="space-y-2">
                    {(data?.admins || []).map((u) => {
                      const isMe = u.id === data?.me.id
                      return (
                        <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/75 px-4 py-3 text-[#0b1f33] ring-1 ring-white/85">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-bold text-[14.5px]">{u.displayName}</span>
                            <code className="rounded bg-sky-50 px-1.5 py-0.5 text-[12px] text-[#284663]">@{u.username}</code>
                            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${u.role === 'super' ? 'bg-sky-500/15 text-east' : 'bg-teal-500/15 text-jade'}`}>
                              {u.role === 'super' ? '超级管理员' : '内容管理员'}
                            </span>
                            {!u.active && <span className="rounded-full bg-coral/15 px-2 py-0.5 text-[11px] font-semibold text-coral">已停用</span>}
                            {isMe && <span className="rounded-full bg-[#0b1f33]/10 px-2 py-0.5 text-[11px] font-medium text-[#284663]">当前登录</span>}
                          </div>
                          {!isMe && (
                            <div className="flex items-center gap-1.5">
                              <button type="button" onClick={() => toggleAdminRole(u)} className="press h-8 rounded-full bg-white px-3 text-[12px] font-semibold text-[#284663] ring-1 ring-sky-900/12 hover:bg-sky-50">
                                {u.role === 'super' ? '降为内容管理员' : '升为超级管理员'}
                              </button>
                              <button type="button" onClick={() => toggleAdminActive(u)} className="press h-8 rounded-full bg-white px-3 text-[12px] font-semibold text-east ring-1 ring-sky-900/12 hover:bg-sky-50">
                                {u.active ? '停用' : '启用'}
                              </button>
                              <button type="button" onClick={() => removeAdminUser(u)} className="press inline-flex h-8 items-center gap-1 rounded-full bg-white px-3 text-[12px] font-semibold text-coral ring-1 ring-coral/25 hover:bg-coral hover:text-white">
                                <Trash2 className="size-3" /> 删除
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <form onSubmit={handleChangePassword} className="glass space-y-3.5 rounded-[26px] p-6">
                  <h2 className="flex items-center gap-2 text-[17px] font-bold text-ink"><KeyRound className="size-4 text-east" /> 修改我的登录口令</h2>
                  <input type="password" value={curPass} onChange={(e) => setCurPass(e.target.value)} placeholder="当前管理员口令"
                    className="h-10 w-full rounded-xl border border-white/70 bg-white/80 px-3 text-[14px] text-[#0b1f33] outline-none focus:border-east" />
                  <input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="新口令（至少 6 位）"
                    className="h-10 w-full rounded-xl border border-white/70 bg-white/80 px-3 text-[14px] text-[#0b1f33] outline-none focus:border-east" />
                  <button type="submit" disabled={passBusy} className="press brand-gradient inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-[13px] font-semibold text-white">
                    <Check className="size-4" /> {passBusy ? '更新中...' : '更新管理员口令'}
                  </button>
                </form>

                <div className="glass space-y-3 rounded-[26px] p-6">
                  <h2 className="flex items-center gap-2 text-[17px] font-bold text-ink"><Globe className="size-4 text-east" /> 公网发布与云端持久化状态</h2>
                  <div className="space-y-2 rounded-2xl bg-white/75 p-4 text-[13px] leading-relaxed text-[#284663]">
                    <p><b>当前数据库存储模式：</b>{data?.stats.dbMode === 'turso' ? '✅ Turso 云端永久 SQLite（0 元永不丢数据）' : '💻 本地 SQLite（上线免费云端时配置 TURSO_DATABASE_URL 即可自动切换云端永久存储）'}</p>
                    <p><b>上传封面持久化：</b>✅ 已启用数据库直存，免费云容器休眠重启后封面图依然永久保留。</p>
                    <p><b>SMTP 自动代发邮件：</b>{data?.stats.smtpConfigured ? '已启用（真实外发）' : '未配置环境变量（当前启用「站内收件箱 + 本地邮箱直发」双通道）'}</p>
                    <p><b>0 元公网部署文件已就绪：</b>根目录已配好 <code className="font-mono">Dockerfile</code>、<code className="font-mono">README.md</code>（Hugging Face Spaces 直传）、<code className="font-mono">render.yaml</code>（Render 免费版）与 <code className="font-mono">DEPLOY.md</code>。</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Admin Post Edit Modal */}
      <ModalShell open={Boolean(editingPost)} onClose={() => setEditingPost(null)} maxWidthClass="max-w-[660px]" ariaLabel="编辑作品">
        <div className="flex items-center justify-between border-b border-sky-900/[0.08] px-6 py-4">
          <h2 className="text-[17px] font-bold text-ink">管理员编辑作品</h2>
          <button type="button" onClick={() => setEditingPost(null)} className="press grid size-8 place-items-center rounded-full text-mute hover:bg-sky-900/[0.06]">
            <X className="size-4" />
          </button>
        </div>
        <form onSubmit={saveEditPost} className="space-y-3.5 p-6">
          <label className="block">
            <span className="mb-1 block text-[12.5px] font-semibold text-ink-2">标题</span>
            <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)}
              className="h-10 w-full rounded-xl border border-sky-900/12 bg-white px-3 text-[14px] text-ink outline-none focus:border-east" />
          </label>
          <label className="block">
            <span className="mb-1 block text-[12.5px] font-semibold text-ink-2">知识海域分类</span>
            <select value={editCategory} onChange={(e) => setEditCategory(e.target.value as CategoryId)}
              className="h-10 w-full rounded-xl border border-sky-900/12 bg-white px-3 text-[14px] text-ink outline-none focus:border-east">
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[12.5px] font-semibold text-ink-2">正文内容</span>
            <textarea rows={8} value={editContent} onChange={(e) => setEditContent(e.target.value)}
              className="w-full rounded-xl border border-sky-900/12 bg-white p-3 text-[14px] leading-relaxed text-ink outline-none focus:border-east" />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditingPost(null)} className="press h-9 rounded-full px-4 text-[13px] text-mute hover:bg-sky-900/[0.05]">取消</button>
            <button type="submit" disabled={savingPost} className="press brand-gradient h-9 rounded-full px-5 text-[13px] font-semibold text-white">
              {savingPost ? '保存中...' : '保存修改'}
            </button>
          </div>
        </form>
      </ModalShell>
    </section>
  )
}
