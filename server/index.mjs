// Cogrel API server: Hono + Dual-mode SQLite/Turso Cloud DB + DB-backed Uploads + Nodemailer SMTP.
import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { mkdirSync, existsSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import nodemailer from 'nodemailer'
import { createDb } from './db.mjs'
import { seedPosts } from './seed.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DATA_DIR = process.env.DATA_DIR || join(ROOT, 'data')
const UPLOAD_DIR = join(DATA_DIR, 'uploads')
mkdirSync(UPLOAD_DIR, { recursive: true })

const CATEGORIES = ['culture', 'trade', 'study', 'language', 'law', 'life', 'career', 'tech']
const TYPES = ['article', 'qa', 'experience', 'guide', 'event']
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[A-Za-z]{2,}$/

const db = createDb(DATA_DIR)

const sha = (s) => createHash('sha256').update(s).digest('hex')
const newId = () => randomBytes(6).toString('base64url')

function hashPassword(pwd) {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(pwd, salt, 32).toString('hex')
  return `${salt}:${derived}`
}
function verifyPassword(pwd, stored) {
  const [salt, hex] = String(stored || '').split(':')
  if (!salt || !hex) return false
  const derived = scryptSync(pwd, salt, 32)
  const expected = Buffer.from(hex, 'hex')
  return derived.length === expected.length && timingSafeEqual(derived, expected)
}

const DEFAULT_SITE = {
  brand: 'Cogrel',
  subtitle: '东西方交流与跨境服务平台',
  heroHeadline: '咱们来发布点什么东西吧！',
  heroEyebrow: 'Cogrel · 公开知识发布中心',
  announcements: [
    'Cogrel 东西方交流与跨境服务平台：开放知识发布，真实点赞收藏与邮箱直达投稿',
    '新功能上线：支持自定义海洋背景壁纸、自定义主次文字颜色、海洋互动桌宠与中英日法四语切换',
    '每篇作品均附作者邮箱与站内投稿信箱，确保读者的来信与互动反馈真实触达',
  ],
  footer: 'Cogrel — 东西方交流与跨境服务平台 · 海洋液态玻璃设计 · 真实互动与作者邮箱直连',
  allowPublish: true,
  allowComments: true,
  enableBlindBox: true,
}

async function getSetting(key, fallback) {
  const row = await db.get('SELECT value FROM site_settings WHERE key = ?', key)
  if (!row) return fallback
  try { return JSON.parse(row.value) } catch { return fallback }
}
async function setSetting(key, value) {
  await db.run(
    'INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    JSON.stringify(value),
  )
}
async function getSiteConfig() {
  const saved = await getSetting('site_config', {})
  return { ...DEFAULT_SITE, ...(saved && typeof saved === 'object' ? saved : {}) }
}

async function logActivity(kind, postId, postTitle, actor, detail = '') {
  await db.run(
    'INSERT INTO activities (id,kind,post_id,post_title,actor,detail,created_at) VALUES (?,?,?,?,?,?,?)',
    newId(), kind, postId, postTitle, actor, detail, Date.now(),
  )
}

async function initDatabase() {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL,
      type TEXT NOT NULL,
      tags TEXT NOT NULL DEFAULT '[]',
      cover TEXT,
      author_name TEXT NOT NULL,
      author_email TEXT NOT NULL,
      author_bio TEXT NOT NULL DEFAULT '',
      likes INTEGER NOT NULL DEFAULT 0,
      bookmarks INTEGER NOT NULL DEFAULT 0,
      views INTEGER NOT NULL DEFAULT 0,
      pinned INTEGER NOT NULL DEFAULT 0,
      token_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at DESC);
    CREATE TABLE IF NOT EXISTS likes (
      post_id TEXT NOT NULL,
      who TEXT NOT NULL,
      PRIMARY KEY (post_id, who)
    );
    CREATE TABLE IF NOT EXISTS bookmarks (
      post_id TEXT NOT NULL,
      who TEXT NOT NULL,
      PRIMARY KEY (post_id, who)
    );
    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_email TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id, created_at DESC);
    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      post_title TEXT NOT NULL,
      author_email TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      sender_email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      smtp_sent INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sub_email ON submissions(author_email, created_at DESC);
    CREATE TABLE IF NOT EXISTS activities (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      post_id TEXT NOT NULL,
      post_title TEXT NOT NULL,
      actor TEXT NOT NULL,
      detail TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_act_created ON activities(created_at DESC);
    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'editor',
      pass_hash TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL DEFAULT '',
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS uploads (
      name TEXT PRIMARY KEY,
      mime TEXT NOT NULL,
      data_b64 TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS gacha_wallets (
      who TEXT PRIMARY KEY,
      tickets INTEGER NOT NULL DEFAULT 1,
      daily_date TEXT NOT NULL DEFAULT '',
      daily_drawn INTEGER NOT NULL DEFAULT 0,
      daily_earned INTEGER NOT NULL DEFAULT 1,
      browse_sec INTEGER NOT NULL DEFAULT 0,
      last_hb INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS gacha_draws (
      id TEXT PRIMARY KEY,
      who TEXT NOT NULL,
      figure_id INTEGER NOT NULL,
      rarity TEXT NOT NULL,
      pack_id TEXT NOT NULL DEFAULT 'ocean-prism',
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_gacha_who ON gacha_draws(who, created_at DESC);
    CREATE TABLE IF NOT EXISTS figure_models (
      figure_id INTEGER PRIMARY KEY,
      filename TEXT NOT NULL,
      size INTEGER NOT NULL DEFAULT 0,
      data_b64 TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `)

  // Safe migrations for existing local SQLite DBs
  try { await db.exec('ALTER TABLE posts ADD COLUMN bookmarks INTEGER NOT NULL DEFAULT 0') } catch {}
  try { await db.exec('ALTER TABLE posts ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0') } catch {}
  try { await db.exec("ALTER TABLE admin_sessions ADD COLUMN admin_id TEXT NOT NULL DEFAULT ''") } catch {}
  await db.run("UPDATE posts SET author_email = REPLACE(author_email, '@dongxihui.example', '@cogrel.example') WHERE author_email LIKE '%@dongxihui.example'")
  await db.run("UPDATE posts SET bookmarks = MAX(CAST(likes * 0.55 AS INTEGER), 12) WHERE bookmarks = 0 AND author_email LIKE '%@cogrel.example'")
  await db.run("UPDATE activities SET actor = '读者' WHERE actor LIKE '%\\%%' ESCAPE '\\'")

  // Seed demo posts on first boot
  const countRow = await db.get('SELECT COUNT(*) AS n FROM posts')
  if (Number(countRow?.n || 0) === 0) {
    const now = Date.now()
    for (let i = 0; i < seedPosts.length; i++) {
      const p = seedPosts[i]
      const id = newId()
      await db.run(
        `INSERT INTO posts (id,title,summary,content,category,type,tags,cover,author_name,author_email,author_bio,likes,bookmarks,views,pinned,token_hash,created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,?,?)`,
        id, p.title, p.summary, p.content, p.category, p.type, JSON.stringify(p.tags), p.cover ?? null,
        p.author_name, p.author_email, p.author_bio, p.likes, p.bookmarks ?? 20, p.views,
        sha(randomBytes(16).toString('hex')), now - (i * 7 + 3) * 3600_000,
      )
      if (i < 4) {
        await db.run(
          'INSERT INTO activities (id,kind,post_id,post_title,actor,detail,created_at) VALUES (?,?,?,?,?,?,?)',
          newId(), 'publish', id, p.title, p.author_name, p.category, now - (i * 7 + 3) * 3600_000,
        )
      }
    }
  }

  // Ensure default super admin account exists (migrating legacy admin_pass_hash if present)
  const adminCount = await db.get('SELECT COUNT(*) AS n FROM admin_users')
  if (Number(adminCount?.n || 0) === 0) {
    const legacyHash = await getSetting('admin_pass_hash', '')
    const passHash = legacyHash || hashPassword(process.env.ADMIN_PASSWORD || 'cogrel2026')
    await db.run(
      'INSERT INTO admin_users (id,username,display_name,role,pass_hash,active,created_at) VALUES (?,?,?,?,?,1,?)',
      newId(), 'admin', '主站长', 'super', passHash, Date.now(),
    )
  }
}

async function getAdmin(c) {
  const token = c.req.header('x-admin-token') || ''
  if (!token) return null
  const now = Date.now()
  await db.run('DELETE FROM admin_sessions WHERE expires_at < ?', now)
  const sess = await db.get('SELECT admin_id, expires_at FROM admin_sessions WHERE token_hash = ?', sha(token))
  if (!sess || Number(sess.expires_at) <= now) return null
  const user = sess.admin_id
    ? await db.get('SELECT id, username, display_name, role, active FROM admin_users WHERE id = ?', sess.admin_id)
    : await db.get("SELECT id, username, display_name, role, active FROM admin_users WHERE role = 'super' LIMIT 1")
  if (!user || !Number(user.active)) return null
  return { id: user.id, username: user.username, displayName: user.display_name, role: user.role }
}

async function isAdmin(c) {
  return Boolean(await getAdmin(c))
}

// Optional SMTP transporter when server env is configured
const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
const mailer = smtpConfigured
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 465),
      secure: String(process.env.SMTP_SECURE ?? 'true') !== 'false',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
  : null

const buckets = new Map()
function limited(key, max, windowMs) {
  const now = Date.now()
  const b = (buckets.get(key) || []).filter((t) => now - t < windowMs)
  if (b.length >= max) { buckets.set(key, b); return true }
  b.push(now); buckets.set(key, b); return false
}
const clientOf = (c) =>
  (c.req.header('x-forwarded-for') || '').split(',')[0].trim() ||
  c.env?.incoming?.socket?.remoteAddress || 'unknown'
const whoOf = (c) => {
  const clientKey = c.req.header('x-client-id')
  return sha((clientKey && clientKey.slice(0, 64)) || (clientOf(c) + (c.req.header('user-agent') || '')))
}
const clean = (v, max) => String(v ?? '').replace(/\u0000/g, '').trim().slice(0, max)
const decodeHeader = (raw, max) => {
  if (!raw) return ''
  try { return clean(decodeURIComponent(raw), max) } catch { return clean(raw, max) }
}

async function enrichRows(rows, who, full = false) {
  if (!rows.length) return []
  const ids = rows.map((r) => r.id)
  const ph = ids.map(() => '?').join(',')
  const [likedRows, savedRows, cRows, sRows] = await Promise.all([
    db.all(`SELECT post_id FROM likes WHERE who = ? AND post_id IN (${ph})`, who, ...ids),
    db.all(`SELECT post_id FROM bookmarks WHERE who = ? AND post_id IN (${ph})`, who, ...ids),
    db.all(`SELECT post_id, COUNT(*) AS n FROM comments WHERE post_id IN (${ph}) GROUP BY post_id`, ...ids),
    db.all(`SELECT post_id, COUNT(*) AS n FROM submissions WHERE post_id IN (${ph}) GROUP BY post_id`, ...ids),
  ])
  const likedSet = new Set(likedRows.map((x) => x.post_id))
  const savedSet = new Set(savedRows.map((x) => x.post_id))
  const cMap = Object.fromEntries(cRows.map((x) => [x.post_id, Number(x.n)]))
  const sMap = Object.fromEntries(sRows.map((x) => [x.post_id, Number(x.n)]))

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    summary: r.summary,
    category: r.category,
    type: r.type,
    tags: JSON.parse(r.tags || '[]'),
    cover: r.cover,
    likes: Number(r.likes || 0),
    bookmarks: Number(r.bookmarks || 0),
    views: Number(r.views || 0),
    pinned: Boolean(Number(r.pinned || 0)),
    commentCount: cMap[r.id] || 0,
    submissionCount: sMap[r.id] || 0,
    likedByMe: likedSet.has(r.id),
    bookmarkedByMe: savedSet.has(r.id),
    createdAt: Number(r.created_at),
    author: { name: r.author_name, ...(full ? { email: r.author_email, bio: r.author_bio } : {}) },
    ...(full ? { content: r.content } : {}),
  }))
}

const app = new Hono()

app.get('/api/health', (c) => c.json({ ok: true, dbMode: db.mode, smtpConfigured }))
app.get('/api/site', async (c) => c.json(await getSiteConfig()))

app.get('/api/stats', async (c) => {
  const [row, authorsRow, commentsRow, submissionsRow, catRows] = await Promise.all([
    db.get('SELECT COUNT(*) AS total, COALESCE(SUM(views),0) AS views, COALESCE(SUM(likes),0) AS likes, COALESCE(SUM(bookmarks),0) AS bookmarks FROM posts'),
    db.get('SELECT COUNT(DISTINCT lower(author_email)) AS n FROM posts'),
    db.get('SELECT COUNT(*) AS n FROM comments'),
    db.get('SELECT COUNT(*) AS n FROM submissions'),
    db.all('SELECT category, COUNT(*) AS n FROM posts GROUP BY category'),
  ])
  const byCat = Object.fromEntries(CATEGORIES.map((k) => [k, 0]))
  for (const r of catRows) byCat[r.category] = Number(r.n)
  return c.json({
    total: Number(row?.total || 0),
    authors: Number(authorsRow?.n || 0),
    views: Number(row?.views || 0),
    likes: Number(row?.likes || 0),
    bookmarks: Number(row?.bookmarks || 0),
    comments: Number(commentsRow?.n || 0),
    submissions: Number(submissionsRow?.n || 0),
    byCategory: byCat,
    smtpConfigured,
    dbMode: db.mode,
  })
})

app.get('/api/activity', async (c) => {
  const rows = await db.all('SELECT id,kind,post_id,post_title,actor,detail,created_at FROM activities ORDER BY created_at DESC LIMIT 30')
  return c.json({
    items: rows.map((r) => ({
      id: r.id, kind: r.kind, postId: r.post_id, postTitle: r.post_title,
      actor: r.actor, detail: r.detail, createdAt: Number(r.created_at),
    })),
  })
})

app.get('/api/authors', async (c) => {
  const rows = await db.all(`
    SELECT lower(author_email) AS email,
           MAX(author_name) AS name,
           MAX(author_bio) AS bio,
           COUNT(*) AS post_count,
           SUM(likes) AS total_likes,
           SUM(bookmarks) AS total_bookmarks,
           SUM(views) AS total_views,
           MAX(created_at) AS latest_at
    FROM posts
    GROUP BY lower(author_email)
    ORDER BY total_likes DESC, post_count DESC
  `)
  const authors = await Promise.all(rows.map(async (r) => {
    const [latest, catRows] = await Promise.all([
      db.get('SELECT id, title, category FROM posts WHERE lower(author_email) = ? ORDER BY created_at DESC LIMIT 1', r.email),
      db.all('SELECT DISTINCT category FROM posts WHERE lower(author_email) = ?', r.email),
    ])
    return {
      email: r.email,
      name: r.name,
      bio: r.bio,
      postCount: Number(r.post_count),
      totalLikes: Number(r.total_likes || 0),
      totalBookmarks: Number(r.total_bookmarks || 0),
      totalViews: Number(r.total_views || 0),
      latestAt: Number(r.latest_at),
      latestPostId: latest?.id || '',
      latestTitle: latest?.title || '',
      categories: catRows.map((x) => x.category),
    }
  }))
  return c.json({ items: authors })
})

app.get('/api/posts', async (c) => {
  const { category, type, q, sort = 'latest', ids, bookmarked, authorEmail } = c.req.query()
  const limit = Math.min(Number(c.req.query('limit')) || 24, 60)
  const offset = Math.max(Number(c.req.query('offset')) || 0, 0)
  const who = whoOf(c)
  const where = []; const args = []
  if (category && CATEGORIES.includes(category)) { where.push('category = ?'); args.push(category) }
  if (type && TYPES.includes(type)) { where.push('type = ?'); args.push(type) }
  if (authorEmail && authorEmail.trim()) { where.push('lower(author_email) = ?'); args.push(authorEmail.trim().toLowerCase()) }
  if (bookmarked === '1') {
    const bRows = await db.all('SELECT post_id FROM bookmarks WHERE who = ?', who)
    const bIds = bRows.map((x) => x.post_id)
    if (!bIds.length) return c.json({ items: [], total: 0 })
    where.push(`id IN (${bIds.map(() => '?').join(',')})`); args.push(...bIds)
  }
  if (ids) {
    const list = ids.split(',').filter(Boolean).slice(0, 100)
    if (!list.length) return c.json({ items: [], total: 0 })
    where.push(`id IN (${list.map(() => '?').join(',')})`); args.push(...list)
  }
  if (q && q.trim()) {
    where.push('(title LIKE ? OR summary LIKE ? OR tags LIKE ? OR author_name LIKE ?)')
    const like = `%${q.trim().slice(0, 50)}%`; args.push(like, like, like, like)
  }
  const w = where.length ? `WHERE ${where.join(' AND ')}` : ''
  const orderMap = {
    hot: 'ORDER BY pinned DESC, (likes * 3 + bookmarks * 4 + views) DESC, created_at DESC',
    likes: 'ORDER BY pinned DESC, likes DESC, created_at DESC',
    bookmarks: 'ORDER BY pinned DESC, bookmarks DESC, created_at DESC',
    views: 'ORDER BY pinned DESC, views DESC, created_at DESC',
    latest: 'ORDER BY pinned DESC, created_at DESC',
  }
  const order = orderMap[sort] || orderMap.latest
  const [rows, totalRow] = await Promise.all([
    db.all(`SELECT id,title,summary,category,type,tags,cover,author_name,likes,bookmarks,views,pinned,created_at FROM posts ${w} ${order} LIMIT ? OFFSET ?`, ...args, limit, offset),
    db.get(`SELECT COUNT(*) AS n FROM posts ${w}`, ...args),
  ])
  return c.json({ items: await enrichRows(rows, who, false), total: Number(totalRow?.n || 0) })
})

app.get('/api/posts/:id', async (c) => {
  const id = c.req.param('id')
  const row = await db.get('SELECT * FROM posts WHERE id = ?', id)
  if (!row) return c.json({ error: '内容不存在或已被作者删除' }, 404)
  if (!limited(`view:${id}:${whoOf(c)}`, 1, 5 * 60_000)) {
    await db.run('UPDATE posts SET views = views + 1 WHERE id = ?', id)
    row.views = Number(row.views || 0) + 1
  }
  const [post] = await enrichRows([row], whoOf(c), true)
  const cmtRows = await db.all('SELECT id,author_name,content,created_at FROM comments WHERE post_id = ? ORDER BY created_at DESC LIMIT 100', id)
  const comments = cmtRows.map((r) => ({ id: r.id, authorName: r.author_name, content: r.content, createdAt: Number(r.created_at) }))
  return c.json({ ...post, comments, smtpConfigured })
})

app.post('/api/posts', async (c) => {
  const site = await getSiteConfig()
  if (!site.allowPublish && !(await isAdmin(c))) return c.json({ error: '管理员已暂时关闭公开发布功能' }, 403)
  if (limited(`post:${clientOf(c)}`, 10, 10 * 60_000)) return c.json({ error: '发布太频繁了，请稍后再试' }, 429)
  let body
  try { body = await c.req.parseBody() } catch { return c.json({ error: '请求格式不正确' }, 400) }
  if (body.website) return c.json({ error: '提交失败' }, 400)

  const p = {
    title: clean(body.title, 80), content: clean(body.content, 20000),
    category: clean(body.category, 20), type: clean(body.type, 20),
    author_name: clean(body.authorName, 30), author_email: clean(body.authorEmail, 120).toLowerCase(),
    author_bio: clean(body.authorBio, 80),
  }
  const errors = {}
  if (p.title.length < 2) errors.title = '标题至少 2 个字'
  if (p.content.length < 5) errors.content = '正文至少 5 个字'
  if (!CATEGORIES.includes(p.category)) errors.category = '请选择一个话题分类'
  if (!TYPES.includes(p.type)) errors.type = '请选择内容形式'
  if (p.author_name.length < 1) errors.authorName = '请填写作者署名'
  if (!EMAIL_RE.test(p.author_email)) errors.authorEmail = '请填写可以正常收信的邮箱'
  if (Object.keys(errors).length) return c.json({ error: Object.values(errors)[0], fields: errors }, 422)

  let tags = []
  try { tags = JSON.parse(String(body.tags || '[]')) } catch {}
  tags = [...new Set((Array.isArray(tags) ? tags : []).map((t) => clean(t, 12).replace(/^#/, '')).filter(Boolean))].slice(0, 5)

  let cover = null
  const file = body.cover
  if (file && typeof file === 'object' && 'arrayBuffer' in file && file.size > 0) {
    const mimeMap = { 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' }
    const extMime = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif' }
    const nameExt = (String(file.name || '').split('.').pop() || '').toLowerCase()
    const ext = mimeMap[file.type] || (['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'].includes(nameExt) ? (nameExt === 'jpeg' ? 'jpg' : nameExt) : '')
    if (!ext) return c.json({ error: '封面仅支持 JPG / PNG / WebP / GIF / AVIF', fields: { cover: '格式不支持' } }, 422)
    if (file.size > 5 * 1024 * 1024) return c.json({ error: '封面不能超过 5MB', fields: { cover: '图片过大' } }, 422)
    const name = `${Date.now()}-${randomBytes(5).toString('hex')}.${ext}`
    const buf = Buffer.from(await file.arrayBuffer())
    // Store permanently inside DB (survives free cloud container restarts!)
    await db.run(
      'INSERT INTO uploads (name, mime, data_b64, created_at) VALUES (?, ?, ?, ?)',
      name, extMime[ext] || 'image/jpeg', buf.toString('base64'), Date.now(),
    )
    cover = `/uploads/${name}`
  }

  const summary = p.content.replace(/\s+/g, ' ').slice(0, 120)
  const id = newId(); const token = randomBytes(18).toString('base64url')
  await db.run(
    `INSERT INTO posts (id,title,summary,content,category,type,tags,cover,author_name,author_email,author_bio,token_hash,created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    id, p.title, summary, p.content, p.category, p.type, JSON.stringify(tags),
    cover, p.author_name, p.author_email, p.author_bio, sha(token), Date.now(),
  )
  await logActivity('publish', id, p.title, p.author_name, p.category)
  // Award +1 blind-box ticket on publishing a post (respecting 30/day cap)
  let earnedTicket = false
  if (site.enableBlindBox) {
    earnedTicket = await grantGachaTicket(whoOf(c), 1)
  }
  return c.json({ id, token, earnedTicket }, 201)
})

app.post('/api/posts/:id/like', async (c) => {
  const id = c.req.param('id')
  const post = await db.get('SELECT id, title FROM posts WHERE id = ?', id)
  if (!post) return c.json({ error: '内容不存在' }, 404)
  const who = whoOf(c)
  const actor = decodeHeader(c.req.header('x-actor-name'), 24) || '读者'
  const has = await db.get('SELECT 1 AS ok FROM likes WHERE post_id = ? AND who = ?', id, who)
  if (has) {
    await db.run('DELETE FROM likes WHERE post_id = ? AND who = ?', id, who)
    await db.run('UPDATE posts SET likes = MAX(likes - 1, 0) WHERE id = ?', id)
  } else {
    await db.run('INSERT INTO likes (post_id, who) VALUES (?, ?)', id, who)
    await db.run('UPDATE posts SET likes = likes + 1 WHERE id = ?', id)
    await logActivity('like', id, post.title, actor)
  }
  const updated = await db.get('SELECT likes FROM posts WHERE id = ?', id)
  return c.json({ liked: !has, likes: Number(updated?.likes || 0) })
})

app.post('/api/posts/:id/bookmark', async (c) => {
  const id = c.req.param('id')
  const post = await db.get('SELECT id, title FROM posts WHERE id = ?', id)
  if (!post) return c.json({ error: '内容不存在' }, 404)
  const who = whoOf(c)
  const actor = decodeHeader(c.req.header('x-actor-name'), 24) || '读者'
  const has = await db.get('SELECT 1 AS ok FROM bookmarks WHERE post_id = ? AND who = ?', id, who)
  if (has) {
    await db.run('DELETE FROM bookmarks WHERE post_id = ? AND who = ?', id, who)
    await db.run('UPDATE posts SET bookmarks = MAX(bookmarks - 1, 0) WHERE id = ?', id)
  } else {
    await db.run('INSERT INTO bookmarks (post_id, who) VALUES (?, ?)', id, who)
    await db.run('UPDATE posts SET bookmarks = bookmarks + 1 WHERE id = ?', id)
    await logActivity('bookmark', id, post.title, actor)
  }
  const updated = await db.get('SELECT bookmarks FROM posts WHERE id = ?', id)
  return c.json({ bookmarked: !has, bookmarks: Number(updated?.bookmarks || 0) })
})

app.post('/api/posts/:id/comments', async (c) => {
  const site = await getSiteConfig()
  if (!site.allowComments && !(await isAdmin(c))) return c.json({ error: '管理员已暂时关闭评论功能' }, 403)
  const id = c.req.param('id')
  const post = await db.get('SELECT id, title FROM posts WHERE id = ?', id)
  if (!post) return c.json({ error: '内容不存在' }, 404)
  if (limited(`cmt:${clientOf(c)}`, 12, 5 * 60_000)) return c.json({ error: '评论太频繁，请稍后再试' }, 429)
  let body
  try { body = await c.req.json() } catch { return c.json({ error: '请求格式错误' }, 400) }
  const authorName = clean(body.authorName, 30)
  const authorEmail = clean(body.authorEmail, 120).toLowerCase()
  const content = clean(body.content, 1000)
  if (authorName.length < 1) return c.json({ error: '请填写你的昵称' }, 422)
  if (content.length < 2) return c.json({ error: '评论至少 2 个字' }, 422)
  const cid = newId()
  const now = Date.now()
  await db.run('INSERT INTO comments (id,post_id,author_name,author_email,content,created_at) VALUES (?,?,?,?,?,?)', cid, id, authorName, authorEmail, content, now)
  await logActivity('comment', id, post.title, authorName, content.slice(0, 60))
  return c.json({ id: cid, authorName, content, createdAt: now }, 201)
})

app.post('/api/posts/:id/submit', async (c) => {
  const id = c.req.param('id')
  const post = await db.get('SELECT id, title, author_name, author_email FROM posts WHERE id = ?', id)
  if (!post) return c.json({ error: '内容不存在' }, 404)
  if (limited(`sub:${clientOf(c)}`, 8, 10 * 60_000)) return c.json({ error: '投稿过于频繁，请稍后再试' }, 429)
  let body
  try { body = await c.req.json() } catch { return c.json({ error: '请求格式错误' }, 400) }
  const senderName = clean(body.senderName, 40)
  const senderEmail = clean(body.senderEmail, 120).toLowerCase()
  const subject = clean(body.subject, 120) || `【Cogrel 投稿/交流】关于《${post.title}》`
  const message = clean(body.message, 5000)
  if (!senderName) return c.json({ error: '请填写你的署名' }, 422)
  if (!EMAIL_RE.test(senderEmail)) return c.json({ error: '请填写你的联系邮箱，方便作者回信' }, 422)
  if (message.length < 10) return c.json({ error: '投稿或交流正文至少 10 个字' }, 422)

  let smtpSent = false
  let smtpError = ''
  if (mailer) {
    try {
      await mailer.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: post.author_email,
        replyTo: `${senderName} <${senderEmail}>`,
        subject,
        text: `你好 ${post.author_name}：\n\n来自 Cogrel（东西方交流与跨境服务平台）的读者「${senderName}」(${senderEmail}) 就你的作品《${post.title}》发来了投稿/交流信件：\n\n${message}\n\n---\n直接回复本邮件即可联系对方。`,
      })
      smtpSent = true
    } catch (e) {
      smtpError = e.message || 'SMTP 发送失败'
    }
  }

  const sid = newId()
  const now = Date.now()
  await db.run(
    'INSERT INTO submissions (id,post_id,post_title,author_email,sender_name,sender_email,subject,message,smtp_sent,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
    sid, id, post.title, post.author_email.toLowerCase(), senderName, senderEmail, subject, message, smtpSent ? 1 : 0, now,
  )
  await logActivity('submission', id, post.title, senderName, subject)

  const mailtoUrl = `mailto:${post.author_email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${message}\n\n—— ${senderName} (${senderEmail})`)}`
  return c.json({ id: sid, smtpSent, smtpError, authorEmail: post.author_email, mailtoUrl, createdAt: now }, 201)
})

app.get('/api/inbox', async (c) => {
  const email = clean(c.req.query('email'), 120).toLowerCase()
  const idsRaw = clean(c.req.query('ids'), 1500)
  const ids = idsRaw ? idsRaw.split(',').filter(Boolean).slice(0, 100) : []
  if (!email && !ids.length) return c.json({ submissions: [], activities: [] })

  const whereSub = []; const argsSub = []
  if (email) { whereSub.push('lower(author_email) = ?'); argsSub.push(email) }
  if (ids.length) { whereSub.push(`post_id IN (${ids.map(() => '?').join(',')})`); argsSub.push(...ids) }
  const subRows = await db.all(
    `SELECT id,post_id,post_title,author_email,sender_name,sender_email,subject,message,smtp_sent,created_at FROM submissions WHERE ${whereSub.join(' OR ')} ORDER BY created_at DESC LIMIT 50`,
    ...argsSub,
  )
  const submissions = subRows.map((r) => ({
    id: r.id, postId: r.post_id, postTitle: r.post_title, authorEmail: r.author_email,
    senderName: r.sender_name, senderEmail: r.sender_email, subject: r.subject,
    message: r.message, smtpSent: Boolean(Number(r.smtp_sent)), createdAt: Number(r.created_at),
  }))

  let postIds = [...ids]
  if (email) {
    const owned = await db.all('SELECT id FROM posts WHERE lower(author_email) = ?', email)
    postIds = [...new Set([...postIds, ...owned.map((x) => x.id)])]
  }
  const actRows = postIds.length
    ? await db.all(
        `SELECT id,kind,post_id,post_title,actor,detail,created_at FROM activities WHERE post_id IN (${postIds.map(() => '?').join(',')}) AND kind != 'publish' ORDER BY created_at DESC LIMIT 50`,
        ...postIds,
      )
    : []
  const activities = actRows.map((r) => ({
    id: r.id, kind: r.kind, postId: r.post_id, postTitle: r.post_title,
    actor: r.actor, detail: r.detail, createdAt: Number(r.created_at),
  }))

  return c.json({ submissions, activities })
})

app.delete('/api/posts/:id', async (c) => {
  const id = c.req.param('id'); const token = c.req.header('x-manage-token') || ''
  const row = await db.get('SELECT token_hash FROM posts WHERE id = ?', id)
  if (!row) return c.json({ error: '内容不存在' }, 404)
  if (!token || sha(token) !== row.token_hash) return c.json({ error: '没有删除权限' }, 403)
  await Promise.all([
    db.run('DELETE FROM posts WHERE id = ?', id),
    db.run('DELETE FROM likes WHERE post_id = ?', id),
    db.run('DELETE FROM bookmarks WHERE post_id = ?', id),
    db.run('DELETE FROM comments WHERE post_id = ?', id),
    db.run('DELETE FROM submissions WHERE post_id = ?', id),
    db.run('DELETE FROM activities WHERE post_id = ?', id),
  ])
  return c.json({ ok: true })
})

// ---------------- Admin Auth & Multi-Admin Management APIs ----------------
app.post('/api/admin/login', async (c) => {
  if (limited(`adm-login:${clientOf(c)}`, 15, 10 * 60_000)) return c.json({ error: '登录尝试过于频繁，请稍后再试' }, 429)
  let body
  try { body = await c.req.json() } catch { return c.json({ error: '请求格式错误' }, 400) }
  const username = clean(body.username || 'admin', 32).toLowerCase()
  const password = String(body.password || '')
  const user = await db.get('SELECT id, username, display_name, role, pass_hash, active FROM admin_users WHERE lower(username) = ?', username)
  if (!user || !verifyPassword(password, user.pass_hash)) return c.json({ error: '管理员账号或口令不正确' }, 401)
  if (!Number(user.active)) return c.json({ error: '该管理员账号已被主站长停用' }, 403)
  const token = randomBytes(24).toString('base64url')
  const expiresAt = Date.now() + 7 * 24 * 3600_000
  await db.run('INSERT INTO admin_sessions (token_hash, admin_id, expires_at) VALUES (?, ?, ?)', sha(token), user.id, expiresAt)
  return c.json({
    token,
    expiresAt,
    user: { id: user.id, username: user.username, displayName: user.display_name, role: user.role },
  })
})

app.post('/api/admin/logout', async (c) => {
  const token = c.req.header('x-admin-token') || ''
  if (token) await db.run('DELETE FROM admin_sessions WHERE token_hash = ?', sha(token))
  return c.json({ ok: true })
})

app.get('/api/admin/me', async (c) => {
  const me = await getAdmin(c)
  if (!me) return c.json({ error: '未登录或会话已过期' }, 401)
  return c.json({ ok: true, user: me, smtpConfigured, dbMode: db.mode })
})

app.post('/api/admin/password', async (c) => {
  const me = await getAdmin(c)
  if (!me) return c.json({ error: '需要管理员权限' }, 401)
  let body
  try { body = await c.req.json() } catch { return c.json({ error: '请求格式错误' }, 400) }
  const current = String(body.currentPassword || '')
  const next = String(body.newPassword || '')
  const row = await db.get('SELECT pass_hash FROM admin_users WHERE id = ?', me.id)
  if (!row || !verifyPassword(current, row.pass_hash)) return c.json({ error: '当前口令不正确' }, 400)
  if (next.length < 6) return c.json({ error: '新口令至少 6 位字符' }, 422)
  await db.run('UPDATE admin_users SET pass_hash = ? WHERE id = ?', hashPassword(next), me.id)
  return c.json({ ok: true })
})

app.get('/api/admin/overview', async (c) => {
  const me = await getAdmin(c)
  if (!me) return c.json({ error: '需要管理员权限' }, 401)
  const [site, statRow, authorsRow, commentsCountRow, submissionsCountRow, postRows, cmtRows, subRows, adminRows] = await Promise.all([
    getSiteConfig(),
    db.get('SELECT COUNT(*) AS total, COALESCE(SUM(views),0) AS views, COALESCE(SUM(likes),0) AS likes, COALESCE(SUM(bookmarks),0) AS bookmarks FROM posts'),
    db.get('SELECT COUNT(DISTINCT lower(author_email)) AS n FROM posts'),
    db.get('SELECT COUNT(*) AS n FROM comments'),
    db.get('SELECT COUNT(*) AS n FROM submissions'),
    db.all('SELECT id,title,summary,content,category,type,tags,cover,author_name,author_email,author_bio,likes,bookmarks,views,pinned,created_at FROM posts ORDER BY pinned DESC, created_at DESC LIMIT 200'),
    db.all(`SELECT c.id, c.post_id, p.title AS post_title, c.author_name, c.author_email, c.content, c.created_at FROM comments c LEFT JOIN posts p ON p.id = c.post_id ORDER BY c.created_at DESC LIMIT 200`),
    db.all('SELECT id,post_id,post_title,author_email,sender_name,sender_email,subject,message,smtp_sent,created_at FROM submissions ORDER BY created_at DESC LIMIT 200'),
    me.role === 'super'
      ? db.all('SELECT id, username, display_name, role, active, created_at FROM admin_users ORDER BY created_at ASC')
      : Promise.resolve([]),
  ])
  return c.json({
    me,
    site,
    stats: {
      total: Number(statRow?.total || 0),
      authors: Number(authorsRow?.n || 0),
      views: Number(statRow?.views || 0),
      likes: Number(statRow?.likes || 0),
      bookmarks: Number(statRow?.bookmarks || 0),
      comments: Number(commentsCountRow?.n || 0),
      submissions: Number(submissionsCountRow?.n || 0),
      smtpConfigured,
      dbMode: db.mode,
    },
    admins: adminRows.map((a) => ({
      id: a.id, username: a.username, displayName: a.display_name, role: a.role, active: Boolean(Number(a.active)), createdAt: Number(a.created_at),
    })),
    posts: postRows.map((r) => ({
      id: r.id, title: r.title, summary: r.summary, content: r.content, category: r.category, type: r.type,
      tags: JSON.parse(r.tags || '[]'), cover: r.cover, likes: Number(r.likes || 0), bookmarks: Number(r.bookmarks || 0),
      views: Number(r.views || 0), pinned: Boolean(Number(r.pinned || 0)), createdAt: Number(r.created_at),
      author: { name: r.author_name, email: r.author_email, bio: r.author_bio },
    })),
    comments: cmtRows.map((r) => ({
      id: r.id, postId: r.post_id, postTitle: r.post_title || '(已删除作品)',
      authorName: r.author_name, authorEmail: r.author_email, content: r.content, createdAt: Number(r.created_at),
    })),
    submissions: subRows.map((r) => ({
      id: r.id, postId: r.post_id, postTitle: r.post_title, authorEmail: r.author_email,
      senderName: r.sender_name, senderEmail: r.sender_email, subject: r.subject,
      message: r.message, smtpSent: Boolean(Number(r.smtp_sent)), createdAt: Number(r.created_at),
    })),
  })
})

app.post('/api/admin/users', async (c) => {
  const me = await getAdmin(c)
  if (!me || me.role !== 'super') return c.json({ error: '仅超级管理员可以添加新管理员' }, 403)
  let body
  try { body = await c.req.json() } catch { return c.json({ error: '请求格式错误' }, 400) }
  const username = clean(body.username, 32).toLowerCase()
  const displayName = clean(body.displayName, 30) || username
  const password = String(body.password || '')
  const role = body.role === 'super' ? 'super' : 'editor'
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) return c.json({ error: '登录账号需为 3-32 位字母、数字或 ._-' }, 422)
  if (password.length < 6) return c.json({ error: '初始口令至少 6 位字符' }, 422)
  const exists = await db.get('SELECT 1 AS ok FROM admin_users WHERE lower(username) = ?', username)
  if (exists) return c.json({ error: '该管理员账号已存在' }, 409)
  const id = newId()
  await db.run(
    'INSERT INTO admin_users (id,username,display_name,role,pass_hash,active,created_at) VALUES (?,?,?,?,?,1,?)',
    id, username, displayName, role, hashPassword(password), Date.now(),
  )
  return c.json({ id, username, displayName, role, active: true }, 201)
})

app.patch('/api/admin/users/:id', async (c) => {
  const me = await getAdmin(c)
  if (!me || me.role !== 'super') return c.json({ error: '仅超级管理员可以修改管理员权限' }, 403)
  const id = c.req.param('id')
  const target = await db.get('SELECT id, username, role, active FROM admin_users WHERE id = ?', id)
  if (!target) return c.json({ error: '管理员不存在' }, 404)
  let body
  try { body = await c.req.json() } catch { return c.json({ error: '请求格式错误' }, 400) }
  const nextRole = body.role === 'super' ? 'super' : body.role === 'editor' ? 'editor' : target.role
  const nextActive = typeof body.active === 'boolean' ? (body.active ? 1 : 0) : Number(target.active)
  if (target.role === 'super' && (nextRole !== 'super' || !nextActive)) {
    const otherSupers = await db.get("SELECT COUNT(*) AS n FROM admin_users WHERE role = 'super' AND active = 1 AND id != ?", id)
    if (Number(otherSupers?.n || 0) === 0) return c.json({ error: '至少保留一位启用中的超级管理员，不能停用或降级' }, 400)
  }
  await db.run('UPDATE admin_users SET role = ?, active = ? WHERE id = ?', nextRole, nextActive, id)
  if (body.password && String(body.password).length >= 6) {
    await db.run('UPDATE admin_users SET pass_hash = ? WHERE id = ?', hashPassword(String(body.password)), id)
  }
  if (!nextActive) await db.run('DELETE FROM admin_sessions WHERE admin_id = ?', id)
  return c.json({ ok: true })
})

app.delete('/api/admin/users/:id', async (c) => {
  const me = await getAdmin(c)
  if (!me || me.role !== 'super') return c.json({ error: '仅超级管理员可以删除管理员' }, 403)
  const id = c.req.param('id')
  if (id === me.id) return c.json({ error: '不能删除当前正在登录的管理员账号' }, 400)
  const target = await db.get('SELECT id, role FROM admin_users WHERE id = ?', id)
  if (!target) return c.json({ error: '管理员不存在' }, 404)
  if (target.role === 'super') {
    const otherSupers = await db.get("SELECT COUNT(*) AS n FROM admin_users WHERE role = 'super' AND active = 1 AND id != ?", id)
    if (Number(otherSupers?.n || 0) === 0) return c.json({ error: '不能删除最后一位超级管理员' }, 400)
  }
  await db.run('DELETE FROM admin_users WHERE id = ?', id)
  await db.run('DELETE FROM admin_sessions WHERE admin_id = ?', id)
  return c.json({ ok: true })
})

app.put('/api/admin/site', async (c) => {
  const me = await getAdmin(c)
  if (!me || me.role !== 'super') return c.json({ error: '仅超级管理员可以修改全站配置' }, 403)
  let body
  try { body = await c.req.json() } catch { return c.json({ error: '请求格式错误' }, 400) }
  const cur = await getSiteConfig()
  const announcements = Array.isArray(body.announcements)
    ? body.announcements.map((x) => clean(x, 160)).filter(Boolean).slice(0, 8)
    : cur.announcements
  const next = {
    brand: clean(body.brand, 32) || cur.brand,
    subtitle: clean(body.subtitle, 80) || cur.subtitle,
    heroHeadline: clean(body.heroHeadline, 60) || cur.heroHeadline,
    heroEyebrow: clean(body.heroEyebrow, 60) || cur.heroEyebrow,
    announcements: announcements.length ? announcements : cur.announcements,
    footer: clean(body.footer, 160) || cur.footer,
    allowPublish: typeof body.allowPublish === 'boolean' ? body.allowPublish : cur.allowPublish,
    allowComments: typeof body.allowComments === 'boolean' ? body.allowComments : cur.allowComments,
    enableBlindBox: typeof body.enableBlindBox === 'boolean' ? body.enableBlindBox : cur.enableBlindBox,
  }
  await setSetting('site_config', next)
  return c.json(next)
})

app.patch('/api/admin/posts/:id', async (c) => {
  if (!(await isAdmin(c))) return c.json({ error: '需要管理员权限' }, 401)
  const id = c.req.param('id')
  const row = await db.get('SELECT * FROM posts WHERE id = ?', id)
  if (!row) return c.json({ error: '作品不存在' }, 404)
  let body
  try { body = await c.req.json() } catch { return c.json({ error: '请求格式错误' }, 400) }
  const title = body.title !== undefined ? clean(body.title, 80) : row.title
  const content = body.content !== undefined ? clean(body.content, 20000) : row.content
  const category = body.category && CATEGORIES.includes(body.category) ? body.category : row.category
  const type = body.type && TYPES.includes(body.type) ? body.type : row.type
  const pinned = typeof body.pinned === 'boolean' ? (body.pinned ? 1 : 0) : Number(row.pinned || 0)
  const summary = content.replace(/\s+/g, ' ').slice(0, 120)
  await db.run(
    'UPDATE posts SET title = ?, summary = ?, content = ?, category = ?, type = ?, pinned = ? WHERE id = ?',
    title, summary, content, category, type, pinned, id,
  )
  return c.json({ ok: true, id, title, category, type, pinned: Boolean(pinned) })
})

app.delete('/api/admin/posts/:id', async (c) => {
  if (!(await isAdmin(c))) return c.json({ error: '需要管理员权限' }, 401)
  const id = c.req.param('id')
  if (!(await db.get('SELECT 1 AS ok FROM posts WHERE id = ?', id))) return c.json({ error: '作品不存在' }, 404)
  await Promise.all([
    db.run('DELETE FROM posts WHERE id = ?', id),
    db.run('DELETE FROM likes WHERE post_id = ?', id),
    db.run('DELETE FROM bookmarks WHERE post_id = ?', id),
    db.run('DELETE FROM comments WHERE post_id = ?', id),
    db.run('DELETE FROM submissions WHERE post_id = ?', id),
    db.run('DELETE FROM activities WHERE post_id = ?', id),
  ])
  return c.json({ ok: true })
})

app.delete('/api/admin/comments/:id', async (c) => {
  if (!(await isAdmin(c))) return c.json({ error: '需要管理员权限' }, 401)
  await db.run('DELETE FROM comments WHERE id = ?', c.req.param('id'))
  return c.json({ ok: true })
})

app.delete('/api/admin/submissions/:id', async (c) => {
  if (!(await isAdmin(c))) return c.json({ error: '需要管理员权限' }, 401)
  await db.run('DELETE FROM submissions WHERE id = ?', c.req.param('id'))
  return c.json({ ok: true })
})

app.get('/api/admin/export', async (c) => {
  const me = await getAdmin(c)
  if (!me || me.role !== 'super') return c.json({ error: '仅超级管理员可以导出全站数据' }, 403)
  const [site, posts, comments, submissions, activities] = await Promise.all([
    getSiteConfig(),
    db.all('SELECT id,title,summary,content,category,type,tags,cover,author_name,author_email,author_bio,likes,bookmarks,views,pinned,created_at FROM posts ORDER BY created_at DESC'),
    db.all('SELECT * FROM comments ORDER BY created_at DESC'),
    db.all('SELECT * FROM submissions ORDER BY created_at DESC'),
    db.all('SELECT * FROM activities ORDER BY created_at DESC LIMIT 500'),
  ])
  return c.json({ exportedAt: new Date().toISOString(), dbMode: db.mode, site, posts, comments, submissions, activities })
})

// ---------------- Blind-Box Gacha Engine (500 Figures, 30/day cap, Post & 3-min Browse rewards) ----------------
const DAILY_GACHA_CAP = 30
const BROWSE_REWARD_SEC = 180
const todayKey = () => new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10)

async function ensureWallet(who) {
  const today = todayKey()
  let w = await db.get('SELECT * FROM gacha_wallets WHERE who = ?', who)
  if (!w) {
    // Welcome 1 starter draw ticket so visitors can immediately experience tearing open a box
    await db.run(
      'INSERT INTO gacha_wallets (who, tickets, daily_date, daily_drawn, daily_earned, browse_sec, last_hb) VALUES (?, 1, ?, 0, 1, 0, 0)',
      who, today,
    )
    w = { who, tickets: 1, daily_date: today, daily_drawn: 0, daily_earned: 1, browse_sec: 0, last_hb: 0 }
  } else if (w.daily_date !== today) {
    await db.run('UPDATE gacha_wallets SET daily_date = ?, daily_drawn = 0, daily_earned = 0, browse_sec = 0 WHERE who = ?', today, who)
    w = { ...w, daily_date: today, daily_drawn: 0, daily_earned: 0, browse_sec: 0 }
  }
  return {
    who: w.who,
    tickets: Number(w.tickets || 0),
    dailyDate: w.daily_date,
    dailyDrawn: Number(w.daily_drawn || 0),
    dailyEarned: Number(w.daily_earned || 0),
    browseSec: Number(w.browse_sec || 0),
    lastHb: Number(w.last_hb || 0),
  }
}

async function grantGachaTicket(who, amount = 1) {
  const w = await ensureWallet(who)
  const remainingToday = Math.max(0, DAILY_GACHA_CAP - w.dailyEarned)
  const add = Math.min(amount, remainingToday)
  if (add <= 0) return false
  await db.run('UPDATE gacha_wallets SET tickets = tickets + ?, daily_earned = daily_earned + ? WHERE who = ?', add, add, who)
  return true
}

function figureRarityById(id) {
  const idx = (id - 1) % 50
  if (idx < 3) return 'SP'   // 30 SP flagship legends
  if (idx < 7) return 'SSR'  // 40 SSR
  if (idx < 13) return 'S'   // 60 S
  if (idx < 21) return 'SR'  // 80 SR
  if (idx < 33) return 'R'   // 120 R
  return 'N'                 // 170 N
}

function rollFigureId(packId) {
  // Pack category filters matching src/data/figures.ts (10 categories of 50 figures each)
  const ranges = packId === 'stage-trend'
    ? [3, 4, 5, 6, 7] // hiphop, football, basketball, cinema, music
    : packId === 'east-west-sage'
      ? [0, 1, 2, 8, 9] // cn_ancient, world_history, science, art, business_sport
      : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
  const pool = []
  for (const catIdx of ranges) {
    for (let i = 0; i < 50; i++) pool.push(catIdx * 50 + i + 1)
  }
  const r = Math.random()
  // 6-tier odds: SP 3%, SSR 6.5%, S 9.5%, SR 15%, R 26%, N 40%
  const targetRarity =
    r < 0.03 ? 'SP'
      : r < 0.095 ? 'SSR'
        : r < 0.19 ? 'S'
          : r < 0.34 ? 'SR'
            : r < 0.60 ? 'R'
              : 'N'
  const filtered = pool.filter((id) => figureRarityById(id) === targetRarity)
  const pickPool = filtered.length ? filtered : pool
  const figureId = pickPool[Math.floor(Math.random() * pickPool.length)]
  return { figureId, rarity: figureRarityById(figureId) }
}

async function getGachaState(who) {
  const site = await getSiteConfig()
  const w = await ensureWallet(who)
  const [rows, modelRows] = await Promise.all([
    db.all(
      'SELECT figure_id, COUNT(*) AS cnt, MIN(created_at) AS first_at, MAX(created_at) AS last_at FROM gacha_draws WHERE who = ? GROUP BY figure_id ORDER BY last_at DESC',
      who,
    ),
    db.all('SELECT figure_id FROM figure_models'),
  ])
  return {
    enabled: Boolean(site.enableBlindBox),
    tickets: w.tickets,
    dailyDrawn: w.dailyDrawn,
    dailyEarned: w.dailyEarned,
    dailyLimit: DAILY_GACHA_CAP,
    browseSec: w.browseSec,
    browseTarget: BROWSE_REWARD_SEC,
    totalUnlocked: rows.length,
    totalCatalog: 500,
    modelIds: modelRows.map((m) => Number(m.figure_id)),
    collection: rows.map((r) => ({
      figureId: Number(r.figure_id),
      count: Number(r.cnt),
      firstAt: Number(r.first_at),
      lastAt: Number(r.last_at),
    })),
  }
}

app.get('/api/gacha/state', async (c) => c.json(await getGachaState(whoOf(c))))

app.post('/api/gacha/heartbeat', async (c) => {
  const site = await getSiteConfig()
  if (!site.enableBlindBox) return c.json({ enabled: false, awarded: false })
  const who = whoOf(c)
  const w = await ensureWallet(who)
  const now = Date.now()
  // Anti-cheat: count real elapsed time since last heartbeat, capped at 35s per tick
  const elapsed = w.lastHb > 0 ? Math.min(35, Math.max(0, Math.floor((now - w.lastHb) / 1000))) : 15
  let nextSec = w.browseSec + elapsed
  let awarded = false
  let tickets = w.tickets
  let dailyEarned = w.dailyEarned
  if (nextSec >= BROWSE_REWARD_SEC) {
    nextSec -= BROWSE_REWARD_SEC
    if (dailyEarned < DAILY_GACHA_CAP) {
      tickets += 1
      dailyEarned += 1
      awarded = true
    }
  }
  await db.run(
    'UPDATE gacha_wallets SET tickets = ?, daily_earned = ?, browse_sec = ?, last_hb = ? WHERE who = ?',
    tickets, dailyEarned, nextSec, now, who,
  )
  return c.json({
    enabled: true,
    awarded,
    tickets,
    dailyDrawn: w.dailyDrawn,
    dailyEarned,
    dailyLimit: DAILY_GACHA_CAP,
    browseSec: nextSec,
    browseTarget: BROWSE_REWARD_SEC,
  })
})

app.post('/api/gacha/draw', async (c) => {
  const site = await getSiteConfig()
  if (!site.enableBlindBox) return c.json({ error: '管理员已暂时关闭盲盒抽卡功能' }, 403)
  const who = whoOf(c)
  const w = await ensureWallet(who)
  if (w.dailyDrawn >= DAILY_GACHA_CAP) return c.json({ error: `今天已达到每日 ${DAILY_GACHA_CAP} 张抽卡上限，明天再来吧！` }, 429)
  if (w.tickets <= 0) return c.json({ error: '当前没有抽卡机会啦！发一篇文章或继续浏览满 3 分钟即可自动获得' }, 400)
  let body = {}
  try { body = await c.req.json() } catch {}
  const packId = ['ocean-prism', 'stage-trend', 'east-west-sage'].includes(body.packId) ? body.packId : 'ocean-prism'
  const { figureId, rarity } = rollFigureId(packId)
  const prev = await db.get('SELECT COUNT(*) AS n FROM gacha_draws WHERE who = ? AND figure_id = ?', who, figureId)
  const isNew = Number(prev?.n || 0) === 0
  await db.run('UPDATE gacha_wallets SET tickets = MAX(tickets - 1, 0), daily_drawn = daily_drawn + 1 WHERE who = ?', who)
  await db.run(
    'INSERT INTO gacha_draws (id, who, figure_id, rarity, pack_id, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    newId(), who, figureId, rarity, packId, Date.now(),
  )
  const state = await getGachaState(who)
  return c.json({ figureId, rarity, isNew, count: Number(prev?.n || 0) + 1, packId, state }, 201)
})

// Custom 3D .glb Figurine Model Storage (allows Super Admin to attach real 3D sculpted .glb models to SP / any figure!)
app.get('/api/gacha/model/:id', async (c) => {
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id) || id < 1 || id > 500) return c.json({ error: '无效角色编号' }, 400)
  const row = await db.get('SELECT data_b64 FROM figure_models WHERE figure_id = ?', id)
  if (!row) return new Response(null, { status: 404 })
  const bytes = Buffer.from(row.data_b64, 'base64')
  return new Response(bytes, {
    headers: { 'content-type': 'model/gltf-binary', 'cache-control': 'public, max-age=86400' },
  })
})

app.get('/api/admin/figure-models', async (c) => {
  const me = await getAdmin(c)
  if (!me) return c.json({ error: '需要管理员权限' }, 401)
  const rows = await db.all('SELECT figure_id, filename, size, updated_at FROM figure_models ORDER BY updated_at DESC')
  return c.json({
    items: rows.map((r) => ({
      figureId: Number(r.figure_id),
      filename: r.filename,
      size: Number(r.size || 0),
      updatedAt: Number(r.updated_at),
    })),
  })
})

app.post('/api/admin/figure-models/:id', async (c) => {
  const me = await getAdmin(c)
  if (!me || me.role !== 'super') return c.json({ error: '仅超级管理员可上传 3D 模型' }, 403)
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id) || id < 1 || id > 500) return c.json({ error: '无效角色编号' }, 400)
  const body = await c.req.parseBody()
  const file = body.model
  if (!(file instanceof File) || file.size === 0) return c.json({ error: '请选择 .glb 格式的 3D 模型文件' }, 422)
  if (file.size > 10 * 1024 * 1024) return c.json({ error: '单个 .glb 模型不能超过 10MB' }, 422)
  const filename = clean(file.name || `figure-${id}.glb`, 80)
  if (!filename.toLowerCase().endsWith('.glb')) return c.json({ error: '仅支持二进制 .glb 模型格式（混元3D/Tripo3D/Blender 均可直接导出）' }, 422)
  const bytes = Buffer.from(await file.arrayBuffer())
  // Verify glTF binary magic header "glTF"
  if (bytes.length < 12 || bytes.toString('ascii', 0, 4) !== 'glTF') {
    return c.json({ error: '文件不是有效的二进制 glTF (.glb) 模型' }, 422)
  }
  const now = Date.now()
  await db.run(
    `INSERT INTO figure_models (figure_id, filename, size, data_b64, updated_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(figure_id) DO UPDATE SET filename = excluded.filename, size = excluded.size, data_b64 = excluded.data_b64, updated_at = excluded.updated_at`,
    id, filename, bytes.length, bytes.toString('base64'), now,
  )
  return c.json({ ok: true, figureId: id, filename, size: bytes.length, updatedAt: now }, 201)
})

app.delete('/api/admin/figure-models/:id', async (c) => {
  const me = await getAdmin(c)
  if (!me || me.role !== 'super') return c.json({ error: '仅超级管理员可删除 3D 模型' }, 403)
  const id = Number(c.req.param('id'))
  await db.run('DELETE FROM figure_models WHERE figure_id = ?', id)
  return c.json({ ok: true })
})

// Real editorial portrait proxy for the 500 collectible figures (Baidu Baike + Wikipedia with in-memory cache)
const portraitCache = new Map()
async function fetchWithTimeout(url, ms = 3000, headers = {}) {
  const ac = new AbortController()
  const t = setTimeout(() => ac.abort(), ms)
  try {
    return await fetch(url, {
      signal: ac.signal,
      redirect: 'follow',
      headers: { 'user-agent': 'CogrelBlindBox/2.0 (https://cogrel.onrender.com)', ...headers },
    })
  } finally {
    clearTimeout(t)
  }
}

async function resolvePortraitUrl(rawName) {
  const q = rawName.replace(/\s+\d+号$/u, '').replace(/致敬款$/u, '').trim()
  if (!q) return ''
  // 1. Try Baidu Baike Lemma Card API (works fast in CN and globally)
  try {
    const r = await fetchWithTimeout(
      `https://baike.baidu.com/api/openapi/BaikeLemmaCardApi?scope=103&format=json&appid=379020&bk_key=${encodeURIComponent(q)}&bk_length=120`,
      2600,
    )
    if (r.ok) {
      const j = await r.json()
      if (j && typeof j.image === 'string' && j.image.startsWith('http')) return j.image
    }
  } catch {}
  // 2. Try zh.wikipedia.org summary API
  try {
    const r = await fetchWithTimeout(
      `https://zh.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(q)}`,
      2600,
    )
    if (r.ok) {
      const j = await r.json()
      const img = j?.originalimage?.source || j?.thumbnail?.source
      if (typeof img === 'string' && img.startsWith('http')) return img
    }
  } catch {}
  // 3. Try en.wikipedia.org search -> summary API (great for English/rap/sports names)
  try {
    const s = await fetchWithTimeout(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=1&format=json`,
      2600,
    )
    if (s.ok) {
      const sj = await s.json()
      const title = sj?.query?.search?.[0]?.title
      if (title) {
        const r = await fetchWithTimeout(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, 2600)
        if (r.ok) {
          const j = await r.json()
          const img = j?.thumbnail?.source || j?.originalimage?.source
          if (typeof img === 'string' && img.startsWith('http')) return img
        }
      }
    }
  } catch {}
  return ''
}

app.get('/api/gacha/portrait', async (c) => {
  const name = clean(c.req.query('name') || '', 48)
  if (!name) return new Response(null, { status: 204 })
  const key = name.toLowerCase()
  const cached = portraitCache.get(key)
  if (cached) {
    if (!cached.bytes) return new Response(null, { status: 204 })
    return new Response(cached.bytes, {
      headers: { 'content-type': cached.mime, 'cache-control': 'public, max-age=86400' },
    })
  }
  const imgUrl = await resolvePortraitUrl(name)
  if (!imgUrl) {
    if (portraitCache.size > 160) portraitCache.clear()
    portraitCache.set(key, { bytes: null, mime: '' })
    return new Response(null, { status: 204 })
  }
  try {
    const imgRes = await fetchWithTimeout(imgUrl, 3500, { referer: 'https://baike.baidu.com/' })
    const mime = imgRes.headers.get('content-type') || 'image/jpeg'
    if (!imgRes.ok || !mime.startsWith('image/')) {
      portraitCache.set(key, { bytes: null, mime: '' })
      return new Response(null, { status: 204 })
    }
    const bytes = new Uint8Array(await imgRes.arrayBuffer())
    if (bytes.byteLength < 800 || bytes.byteLength > 4 * 1024 * 1024) {
      portraitCache.set(key, { bytes: null, mime: '' })
      return new Response(null, { status: 204 })
    }
    if (portraitCache.size > 160) portraitCache.clear()
    portraitCache.set(key, { bytes, mime })
    return new Response(bytes, {
      headers: { 'content-type': mime, 'cache-control': 'public, max-age=86400' },
    })
  } catch {
    portraitCache.set(key, { bytes: null, mime: '' })
    return new Response(null, { status: 204 })
  }
})

// Serve DB-persisted uploads first (works permanently on free ephemeral cloud containers!), falling back to local disk.
app.get('/uploads/:name', async (c) => {
  const name = c.req.param('name').replace(/[^a-zA-Z0-9._-]/g, '')
  const row = await db.get('SELECT mime, data_b64 FROM uploads WHERE name = ?', name)
  if (row) {
    const bytes = Buffer.from(row.data_b64, 'base64')
    return new Response(bytes, {
      headers: { 'content-type': row.mime, 'cache-control': 'public, max-age=31536000, immutable' },
    })
  }
  const diskPath = join(UPLOAD_DIR, name)
  if (existsSync(diskPath)) {
    const ext = (name.split('.').pop() || '').toLowerCase()
    const mime = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif' }[ext] || 'application/octet-stream'
    return new Response(readFileSync(diskPath), {
      headers: { 'content-type': mime, 'cache-control': 'public, max-age=31536000, immutable' },
    })
  }
  return c.json({ error: 'Not found' }, 404)
})

const DIST = join(ROOT, 'dist')
if (existsSync(DIST)) {
  app.use('/*', serveStatic({ root: 'dist' }))
  const html = readFileSync(join(DIST, 'index.html'), 'utf8')
  app.get('*', (c) => (c.req.path.startsWith('/api/') ? c.json({ error: 'Not found' }, 404) : c.html(html)))
}

const port = Number(process.env.PORT) || 8787
process.chdir(ROOT)
await initDatabase()
serve({ fetch: app.fetch, port }, () => {
  console.log(`Cogrel server on http://localhost:${port} (DB: ${db.mode}, SMTP: ${smtpConfigured ? 'enabled' : 'inbox+mailto'})`)
})
