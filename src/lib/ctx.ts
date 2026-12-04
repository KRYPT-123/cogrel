import { createContext, useContext } from 'react'
import type { CategoryId, PostType } from './constants'
import type { Stats } from './api'
import type { Dict, Lang } from './i18n'

export type Draft = {
  title: string
  content: string
  category: CategoryId | ''
  type: PostType
  tags: string[]
  cover: File | null
}

export type InfoKind = 'guide' | 'about' | null

type Ctx = {
  stats: Stats | null
  lang: Lang
  setLang: (l: Lang) => void
  t: Dict
  openPublish: (draft?: Partial<Draft>) => void
  openInfo: (k: InfoKind) => void
  openWallpaper: () => void
  refreshKey: number
  bumpRefresh: () => void
  openNav: () => void
  inboxCount: number
  enableBlindBox: boolean
  gachaTickets: number
}

export const AppCtx = createContext<Ctx>(null as unknown as Ctx)
export const useApp = () => useContext(AppCtx)
