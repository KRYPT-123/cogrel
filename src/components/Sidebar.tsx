import {
  Home, Compass, Users, Wrench, BarChart3, PenSquare, Bookmark, Inbox, Gift,
  BookOpenCheck, Info, PanelLeftClose, PanelLeft, Plus, Mail, ShieldCheck,
} from 'lucide-react'
import { motion } from 'motion/react'
import { CATEGORIES } from '../lib/constants'
import { useApp } from '../lib/ctx'
import { cn, go, useMine, useSaved } from '../lib/store'
import { CogrelLogo } from './Chrome'

type Props = { route: string; collapsed?: boolean; onToggle?: () => void; onNavigate?: () => void }

export function Sidebar({ route, collapsed = false, onToggle, onNavigate }: Props) {
  const { stats, t, openPublish, openInfo, inboxCount, enableBlindBox, gachaTickets } = useApp()
  const [mine] = useMine()
  const [saved] = useSaved()
  const activeCat = route.startsWith('/c/') ? route.slice(3) : ''

  const nav = (path: string) => {
    go(path)
    onNavigate?.()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const Item = ({ active, icon: Icon, label, badge, onClick }: { active?: boolean; icon: typeof Home; label: string; badge?: React.ReactNode; onClick: () => void }) => (
    <button
      onClick={onClick}
      title={collapsed ? label : undefined}
      className={cn(
        'press group relative flex h-8.5 w-full items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium text-ink/90 hover:bg-white/40 hover:text-ink',
        active && 'text-ink',
        collapsed && 'justify-center px-0',
      )}
    >
      {active && (
        <motion.span
          layoutId="nav-active"
          transition={{ type: 'spring', bounce: 0, duration: 0.38 }}
          className="absolute inset-0 rounded-xl bg-white/58 shadow-[0_6px_16px_-8px_rgba(11,31,51,0.2),inset_0_1px_0_rgba(255,255,255,0.85)] ring-1 ring-white/70 backdrop-blur-md"
        />
      )}
      <Icon className={cn('relative size-[17px] shrink-0', active ? 'text-east' : 'text-mute group-hover:text-ink')} strokeWidth={1.9} aria-hidden />
      {!collapsed && <span className={cn('relative flex-1 truncate text-left', active && 'font-semibold')}>{label}</span>}
      {!collapsed && badge}
    </button>
  )

  const Count = ({ n, accent }: { n?: number; accent?: boolean }) =>
    n ? (
      <span className={cn('relative rounded-full px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums', accent ? 'bg-coral/15 text-coral' : 'text-mute')}>
        {n}
      </span>
    ) : null

  return (
    <div className="flex h-full flex-col">
      <div className={cn('flex h-16 items-center justify-between px-4', collapsed && 'justify-center px-0')}>
        <CogrelLogo compact={collapsed} />
        {onToggle && !collapsed && (
          <button onClick={onToggle} aria-label="收起侧边栏" className="press grid size-7 place-items-center rounded-lg text-mute hover:bg-white/70 hover:text-ink">
            <PanelLeftClose className="size-4" />
          </button>
        )}
      </div>
      {onToggle && collapsed && (
        <button onClick={onToggle} aria-label="展开侧边栏" className="press mx-auto mb-2 grid size-8 place-items-center rounded-lg text-mute hover:bg-white/70 hover:text-ink">
          <PanelLeft className="size-4" />
        </button>
      )}

      <nav className={cn('no-scrollbar flex-1 overflow-y-auto px-3 pb-3', collapsed && 'px-2')}>
        <div className="space-y-0.5">
          <Item icon={Home} label={t.nav.home} active={route === '/'} onClick={() => nav('/')} />
          <Item icon={Compass} label={t.nav.plaza} active={route === '/plaza'} onClick={() => nav('/plaza')} />
          <Item icon={Users} label={t.nav.authors} active={route === '/authors'} onClick={() => nav('/authors')} badge={<Count n={stats?.authors} />} />
          <Item icon={Wrench} label={t.nav.services} active={route === '/services'} onClick={() => nav('/services')} />
          <Item icon={BarChart3} label={t.nav.insights} active={route === '/insights'} onClick={() => nav('/insights')} />
          {enableBlindBox && (
            <Item
              icon={Gift}
              label="潮玩盲盒"
              active={route === '/blindbox'}
              onClick={() => nav('/blindbox')}
              badge={
                gachaTickets > 0 ? (
                  <span className="relative rounded-full bg-east/18 px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums text-east">
                    {gachaTickets}抽
                  </span>
                ) : (
                  <span className="relative rounded-full bg-sky-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-mute">
                    500款
                  </span>
                )
              }
            />
          )}
        </div>

        <div className="my-2.5 h-px bg-sky-900/[0.07]" />

        <div className="space-y-0.5">
          <Item icon={Inbox} label={t.nav.inbox} active={route === '/inbox'} onClick={() => nav('/inbox')} badge={<Count n={inboxCount} accent />} />
          <Item icon={PenSquare} label={t.nav.mine} active={route === '/mine'} onClick={() => nav('/mine')} badge={<Count n={Object.keys(mine).length} />} />
          <Item icon={Bookmark} label={t.nav.saved} active={route === '/saved'} onClick={() => nav('/saved')} badge={<Count n={saved.length} />} />
        </div>

        {!collapsed && <p className="mb-1 mt-3.5 px-3 text-[11px] font-semibold tracking-wider text-mute/80 uppercase">{t.nav.topicsTitle}</p>}
        {collapsed && <div className="mx-auto my-2.5 h-px w-6 bg-sky-900/10" />}
        <div className="space-y-0.5">
          {CATEGORIES.map((c) => (
            <Item
              key={c.id}
              icon={c.icon}
              label={t.cats[c.id].label}
              active={activeCat === c.id}
              onClick={() => nav(`/c/${c.id}`)}
              badge={<Count n={stats?.byCategory[c.id]} />}
            />
          ))}
        </div>

        {!collapsed && <p className="mb-1 mt-3.5 px-3 text-[11px] font-semibold tracking-wider text-mute/80 uppercase">{t.nav.platformTitle}</p>}
        {collapsed && <div className="mx-auto my-2.5 h-px w-6 bg-sky-900/10" />}
        <div className="space-y-0.5">
          <Item icon={ShieldCheck} label="管理后台" active={route === '/admin'} onClick={() => nav('/admin')} />
          <Item icon={BookOpenCheck} label={t.nav.guide} onClick={() => { openInfo('guide'); onNavigate?.() }} />
          <Item icon={Info} label={t.nav.about} onClick={() => { openInfo('about'); onNavigate?.() }} />
        </div>
      </nav>

      <div className={cn('p-3 pt-2', collapsed && 'px-2')}>
        {collapsed ? (
          <button onClick={() => openPublish()} aria-label={t.publishWork} className="press brand-gradient mx-auto grid size-10 place-items-center rounded-xl text-white shadow-lg">
            <Plus className="size-5" />
          </button>
        ) : (
          <div className="glass-soft rounded-2xl p-3">
            <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
              <Mail className="size-3.5 text-east" aria-hidden /> {t.sidebarCard.title}
            </p>
            <p className="mt-1 text-[11.5px] leading-snug text-mute">{t.sidebarCard.desc}</p>
            <button
              onClick={() => { openPublish(); onNavigate?.() }}
              className="press brand-gradient mt-2.5 flex h-8.5 w-full items-center justify-center gap-1.5 rounded-xl text-[12.5px] font-semibold text-white shadow-sm hover:brightness-105"
            >
              <Plus className="size-3.5" aria-hidden /> {t.publishWork}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
