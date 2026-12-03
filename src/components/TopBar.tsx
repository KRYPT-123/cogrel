import { DropdownMenu } from 'radix-ui'
import { Menu, Plus, Globe, Check, Image as ImageIcon, Bell, Heart, Files } from 'lucide-react'
import { LANGS } from '../lib/i18n'
import { useApp } from '../lib/ctx'
import { compact } from '../lib/api'
import { go } from '../lib/store'
import { CogrelLogo } from './Chrome'
import { ProfileChip } from './Profile'

export function TopBar() {
  const { stats, lang, setLang, t, openPublish, openWallpaper, openNav, inboxCount } = useApp()
  const activeLang = LANGS.find((l) => l.id === lang) ?? LANGS[0]

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 px-4 sm:gap-2.5 sm:px-6 lg:justify-end">
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-paper/75 to-transparent backdrop-blur-[3px] lg:hidden" />
      <button onClick={openNav} aria-label="打开导航" className="press glass-soft grid size-9 shrink-0 place-items-center rounded-xl text-ink lg:hidden">
        <Menu className="size-[18px]" />
      </button>
      <div className="min-w-0 lg:hidden"><CogrelLogo compact /></div>
      <span className="font-display text-[20px] font-bold text-ink lg:hidden">Cogrel</span>
      <div className="flex-1 lg:hidden" />

      {/* Live DB Stats Pill */}
      {stats && (
        <button
          type="button"
          onClick={() => go('/insights')}
          title={t.nav.insights}
          className="press glass-soft hidden items-center gap-3 rounded-full px-3.5 py-1.5 text-[12px] text-ink-2 hover:bg-white/85 xl:flex"
        >
          <span className="flex items-center gap-1.5">
            <Files className="size-3.5 text-east" aria-hidden />
            <b className="font-semibold tabular-nums text-ink">{compact(stats.total)}</b> {t.stats.posts}
          </span>
          <span className="h-3 w-px bg-sky-900/12" />
          <span className="flex items-center gap-1.5">
            <Heart className="size-3.5 text-coral" aria-hidden />
            <b className="font-semibold tabular-nums text-ink">{compact(stats.likes)}</b> {t.stats.likes}
          </span>
        </button>
      )}

      {/* 4-Language Switcher (中文 / EN / 日本語 / FR) */}
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            aria-label="切换语言 / Switch Language"
            className="press glass-soft flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium text-ink-2 hover:bg-white/90 hover:text-ink"
          >
            <Globe className="size-3.5 text-east" aria-hidden />
            <span>{activeLang.short}</span>
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            sideOffset={8}
            align="end"
            className="glass z-[10050] min-w-[168px] rounded-2xl p-1.5 data-[state=open]:animate-[pop_160ms_var(--ease-out-soft)]"
          >
            {LANGS.map((item) => (
              <DropdownMenu.Item
                key={item.id}
                onSelect={() => setLang(item.id)}
                className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-[13px] text-ink-2 outline-none data-[highlighted]:bg-white data-[highlighted]:text-ink"
              >
                <span className="font-medium">{item.native}</span>
                {lang === item.id && <Check className="size-3.5 text-east" />}
              </DropdownMenu.Item>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      {/* Ocean Wallpaper Customizer */}
      <button
        type="button"
        onClick={openWallpaper}
        title={t.top.wallpaper}
        aria-label={t.top.wallpaper}
        className="press glass-soft flex h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12.5px] font-medium text-ink-2 hover:bg-white/90 hover:text-ink sm:px-3"
      >
        <ImageIcon className="size-3.5 text-east" aria-hidden />
        <span className="hidden md:inline">{t.top.wallpaper}</span>
      </button>

      {/* Real Inbox / Notification Bell */}
      <button
        type="button"
        onClick={() => go('/inbox')}
        title={t.top.inbox}
        aria-label={t.top.inbox}
        className="press glass-soft relative grid size-9 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-white/90 hover:text-ink"
      >
        <Bell className="size-4" />
        {inboxCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-coral px-1 text-[10px] font-bold text-white shadow">
            {inboxCount > 9 ? '9+' : inboxCount}
          </span>
        )}
      </button>

      <div className="hidden sm:block"><ProfileChip /></div>

      <button
        onClick={() => openPublish()}
        className="press brand-gradient flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-semibold text-white shadow-[0_10px_22px_-8px_rgba(2,132,199,0.7)] hover:brightness-105 sm:px-4"
      >
        <Plus className="size-4 shrink-0" aria-hidden />
        <span className="hidden sm:inline">{t.publishWork}</span>
        <span className="sm:hidden">{t.publishShort}</span>
      </button>
    </header>
  )
}
