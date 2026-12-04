import { useCallback, useEffect, useMemo, useState } from 'react'
import { Toaster, toast } from 'sonner'
import { api, type SiteConfig, type Stats } from './lib/api'
import { AppCtx, type Draft, type InfoKind } from './lib/ctx'
import { DICTS } from './lib/i18n'
import { go, useHashRoute, useLang, useMine, useProfile, useTextColors } from './lib/store'
import { AnnouncementBar, Background } from './components/Chrome'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import { HeroComposer } from './components/HeroComposer'
import { TopicShowcase } from './components/TopicShowcase'
import { Plaza } from './components/Plaza'
import { PublishModal } from './components/PublishModal'
import { PostDetailModal } from './components/PostDetailModal'
import { InfoModal } from './components/InfoModal'
import { WallpaperModal } from './components/WallpaperModal'
import { DrawerShell } from './components/ModalShell'
import { AuthorsPage } from './components/AuthorsPage'
import { ServicesPage } from './components/ServicesPage'
import { InsightsPage } from './components/InsightsPage'
import { InboxPage } from './components/InboxPage'
import { OceanPet } from './components/OceanPet'
import { AdminPage } from './components/AdminPage'
import { BlindBoxPage } from './components/BlindBoxPage'

export function App() {
  const route = useHashRoute()
  const [lang, setLang] = useLang()
  const [profile] = useProfile()
  const [mine] = useMine()
  const [textColors] = useTextColors()
  const [siteCfg, setSiteCfg] = useState<SiteConfig | null>(null)
  const [stats, setStats] = useState<Stats | null>(null)
  const [inboxCount, setInboxCount] = useState(0)
  const [gachaTickets, setGachaTickets] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)

  const t = useMemo(() => {
    const base = DICTS[lang] ?? DICTS.zh
    if (!siteCfg) return base
    if (lang !== 'zh') return { ...base, brand: siteCfg.brand || base.brand }
    return {
      ...base,
      brand: siteCfg.brand || base.brand,
      subtitle: siteCfg.subtitle || base.subtitle,
      announcements: siteCfg.announcements?.length ? siteCfg.announcements : base.announcements,
      footer: siteCfg.footer || base.footer,
      hero: {
        ...base.hero,
        headline: siteCfg.heroHeadline || base.hero.headline,
        eyebrow: siteCfg.heroEyebrow || base.hero.eyebrow,
      },
    }
  }, [lang, siteCfg])

  // Apply user's custom primary & secondary text colors live to CSS custom properties
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--color-ink', textColors.primary)
    root.style.setProperty('--color-ink-2', `color-mix(in srgb, ${textColors.primary} 78%, ${textColors.secondary})`)
    root.style.setProperty('--color-mute', textColors.secondary)
    root.dataset.textShadow = textColors.shadow ? '1' : '0'
  }, [textColors])

  const [collapsed, setCollapsed] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const [publishState, setPublishState] = useState<{ open: boolean; draft: Partial<Draft> | null }>({ open: false, draft: null })
  const [infoKind, setInfoKind] = useState<InfoKind>(null)
  const [wallpaperOpen, setWallpaperOpen] = useState(false)

  const bumpRefresh = useCallback(() => setRefreshKey((k) => k + 1), [])

  useEffect(() => {
    document.title = `${t.brand} — ${t.subtitle}`
  }, [t.brand, t.subtitle])

  const enableBlindBox = siteCfg?.enableBlindBox !== false

  useEffect(() => {
    api.stats().then(setStats).catch(() => {})
    api.site().then(setSiteCfg).catch(() => {})
  }, [refreshKey])

  useEffect(() => {
    if (!enableBlindBox) { setGachaTickets(0); return }
    api.gacha.state().then((s) => setGachaTickets(s.tickets)).catch(() => {})
  }, [enableBlindBox, refreshKey])

  // Global 3-minute active browsing tracker -> awards +1 blind-box ticket every 180s (up to 30/day)
  useEffect(() => {
    if (!enableBlindBox) return
    const ping = () => {
      if (document.visibilityState !== 'visible') return
      api.gacha.heartbeat()
        .then((res) => {
          if (typeof res.tickets === 'number') setGachaTickets(res.tickets)
          if (res.awarded) {
            setRefreshKey((k) => k + 1)
            toast.success('浏览满 3 分钟，获得 +1 次潮玩盲盒抽卡机会！', {
              action: { label: '去抽盲盒', onClick: () => go('/blindbox') },
            })
          }
        })
        .catch(() => {})
    }
    const id = setInterval(ping, 30_000)
    return () => clearInterval(id)
  }, [enableBlindBox])

  const mineIdsKey = Object.keys(mine).join(',')
  useEffect(() => {
    const ids = mineIdsKey ? mineIdsKey.split(',') : []
    if (!profile.email && !ids.length) { setInboxCount(0); return }
    api.inbox(profile.email, ids)
      .then((res) => setInboxCount(res.submissions.length + res.activities.length))
      .catch(() => {})
  }, [profile.email, mineIdsKey, refreshKey])

  const openPublish = useCallback((draft?: Partial<Draft>) => {
    setPublishState({ open: true, draft: draft ?? null })
  }, [])

  const postMatch = route.match(/^\/post\/([^/?#]+)/)
  const activePostId = postMatch ? postMatch[1] : null
  const catMatch = route.match(/^\/c\/([^/?#]+)/)
  const activeCategory = catMatch ? catMatch[1] : ''

  const [bgRoute, setBgRoute] = useState('/')
  useEffect(() => {
    if (!activePostId) setBgRoute(route || '/')
  }, [route, activePostId])

  const viewRoute = activePostId ? bgRoute : route
  const isHome = viewRoute === '/' || viewRoute === ''
  const isPlaza = viewRoute === '/plaza'
  const isAuthors = viewRoute === '/authors'
  const isServices = viewRoute === '/services'
  const isInsights = viewRoute === '/insights'
  const isInbox = viewRoute === '/inbox'
  const isAdmin = viewRoute === '/admin'
  const isBlindBox = viewRoute === '/blindbox'
  const isMine = viewRoute === '/mine'
  const isSaved = viewRoute === '/saved'
  const viewCat = viewRoute.startsWith('/c/') ? viewRoute.slice(3) : ''

  return (
    <AppCtx.Provider
      value={{
        stats,
        lang,
        setLang,
        t,
        openPublish,
        openInfo: setInfoKind,
        openWallpaper: () => setWallpaperOpen(true),
        refreshKey,
        bumpRefresh,
        openNav: () => setNavOpen(true),
        inboxCount,
        enableBlindBox,
        gachaTickets,
      }}
    >
      <Background />
      <Toaster position="top-center" richColors />

      <div className="stage-text-zone flex min-h-dvh flex-col">
        <AnnouncementBar />

        <div className="flex flex-1">
          {/* Desktop Apple Liquid Glass Sidebar */}
          <aside
            className={`glass-sidebar sticky top-0 hidden h-[calc(100dvh-2.5rem)] shrink-0 flex-col transition-[width] duration-300 ease-[var(--ease-out-soft)] lg:flex ${
              collapsed ? 'w-[76px]' : 'w-[252px]'
            }`}
          >
            <Sidebar route={viewRoute} collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
          </aside>

          {/* Mobile Drawer Sidebar */}
          <DrawerShell open={navOpen} onClose={() => setNavOpen(false)} ariaLabel="主导航菜单">
            <Sidebar route={viewRoute} onNavigate={() => setNavOpen(false)} />
          </DrawerShell>

          {/* Main Stage */}
          <div className="flex min-w-0 flex-1 flex-col">
            <TopBar />

            <main className="flex-1 px-4 sm:px-6 lg:px-8">
              {isHome && (
                <>
                  <HeroComposer />
                  <TopicShowcase activeCategory={activeCategory || viewCat} />
                  <Plaza mode="all" />
                </>
              )}
              {isPlaza && <Plaza mode="plaza" />}
              {viewCat && <Plaza mode="category" category={viewCat} />}
              {isMine && <Plaza mode="mine" />}
              {isSaved && <Plaza mode="saved" />}
              {isAuthors && <AuthorsPage />}
              {isServices && <ServicesPage />}
              {isInsights && <InsightsPage />}
              {isInbox && <InboxPage />}
              {isBlindBox && <BlindBoxPage />}
              {isAdmin && <AdminPage />}
            </main>

            <footer className="mt-auto border-t border-sky-900/[0.07] px-6 py-5 text-center text-[12px] text-mute">
              <p>{t.footer}</p>
            </footer>
          </div>
        </div>
      </div>

      <PublishModal
        open={publishState.open}
        initial={publishState.draft}
        onClose={() => setPublishState((s) => ({ ...s, open: false }))}
      />

      <PostDetailModal
        postId={activePostId}
        onClose={() => go(bgRoute || '/')}
      />

      <InfoModal
        kind={infoKind}
        onClose={() => setInfoKind(null)}
        onPublish={() => openPublish()}
      />

      <WallpaperModal
        open={wallpaperOpen}
        onClose={() => setWallpaperOpen(false)}
      />

      <OceanPet />
    </AppCtx.Provider>
  )
}
