// 500 Individually Audited Collectible Figures (Single Source of Truth from server/figuresCatalog.mjs)
// 10 Domains x 50 Figures = 500 Unique Collectibles (#001 - #500)
import { FIGURE_CATEGORIES_RAW } from '../../server/figuresCatalog.mjs'

export type Rarity = 'N' | 'R' | 'SR' | 'S' | 'SSR' | 'SP'
export const RARITY_ORDER: Rarity[] = ['SP', 'SSR', 'S', 'SR', 'R', 'N']

export type FigureCategory =
  | 'cn_ancient'
  | 'world_history'
  | 'science'
  | 'hiphop'
  | 'football'
  | 'basketball'
  | 'cinema'
  | 'music'
  | 'art'
  | 'business_sport'

export type Figure = {
  id: number // 1..500
  code: string // "#001"
  name: string
  alias: string
  category: FigureCategory
  categoryLabel: string
  rarity: Rarity
  palette: [string, string, string]
  prop: 'scroll' | 'crown' | 'atom' | 'mic' | 'football' | 'basketball' | 'clapper' | 'guitar' | 'brush' | 'trophy'
  headgear: 'none' | 'cap' | 'crown' | 'headband' | 'beret' | 'headphones' | 'laurel' | 'glasses' | 'hat'
  quote: string
}

export const FIGURE_CATEGORIES = FIGURE_CATEGORIES_RAW as unknown as {
  id: FigureCategory
  label: string
  prop: Figure['prop']
  palettes: [string, string, string][]
  headgears: Figure['headgear'][]
  quotePrefix: string
  entries: [string, string, Rarity][]
}[]

export const ALL_FIGURES: Figure[] = (() => {
  const list: Figure[] = []
  let id = 1
  for (const cat of FIGURE_CATEGORIES) {
    cat.entries.forEach(([name, alias, rarity], idx) => {
      const palette = cat.palettes[(idx + id) % cat.palettes.length]
      const headgear = cat.headgears[(idx * 3 + id) % cat.headgears.length]
      list.push({
        id,
        code: `#${String(id).padStart(3, '0')}`,
        name,
        alias,
        category: cat.id,
        categoryLabel: cat.label,
        rarity,
        palette,
        prop: cat.prop,
        headgear,
        quote: `${cat.quotePrefix} · ${alias}`,
      })
      id++
    })
  }
  return list
})()

export const SP_FIGURES: Figure[] = ALL_FIGURES.filter((f) => f.rarity === 'SP')
export const FIGURE_BY_ID = new Map<number, Figure>(ALL_FIGURES.map((f) => [f.id, f]))

export const RARITY_META: Record<
  Rarity,
  {
    label: string
    short: string
    tier: number // 1 (N) .. 6 (SP)
    color: string
    bg: string
    glow: string
    foilDesc: string
  }
> = {
  SP: {
    label: 'SP · 至尊限定',
    short: 'SP',
    tier: 6,
    color: '#fbbf24',
    bg: 'linear-gradient(135deg,#090d16,#3b2606,#fbbf24,#f472b6,#38bdf8)',
    glow: 'rgba(251,191,36,0.75)',
    foilDesc: '黑金钻彩双层光栅 + 3D 典藏手办位',
  },
  SSR: {
    label: 'SSR · 鎏金传说',
    short: 'SSR',
    tier: 5,
    color: '#d97706',
    bg: 'linear-gradient(135deg,#fef08a,#f59e0b,#ea580c)',
    glow: 'rgba(245,158,11,0.62)',
    foilDesc: '24K 鎏金全息虹彩光栅闪卡',
  },
  S: {
    label: 'S · 绯红铂金',
    short: 'S',
    tier: 4,
    color: '#e11d48',
    bg: 'linear-gradient(135deg,#fda4af,#e11d48,#7c3aed)',
    glow: 'rgba(225,29,72,0.52)',
    foilDesc: '绯红铂金立体光栅折光卡',
  },
  SR: {
    label: 'SR · 紫晶大师',
    short: 'SR',
    tier: 3,
    color: '#7c3aed',
    bg: 'linear-gradient(135deg,#ddd6fe,#8b5cf6,#38bdf8)',
    glow: 'rgba(139,92,246,0.48)',
    foilDesc: '紫晶棱镜星芒折射闪卡',
  },
  R: {
    label: 'R · 蓝晶名家',
    short: 'R',
    tier: 2,
    color: '#0284c7',
    bg: 'linear-gradient(135deg,#bae6fd,#0284c7,#2dd4bf)',
    glow: 'rgba(2,132,199,0.42)',
    foilDesc: '海蓝拉丝微光栅折射卡',
  },
  N: {
    label: 'N · 银雾典藏',
    short: 'N',
    tier: 1,
    color: '#334155',
    bg: 'linear-gradient(135deg,#e2e8f0,#64748b,#38bdf8)',
    glow: 'rgba(100,116,139,0.34)',
    foilDesc: '珠光银雾浮雕典藏卡',
  },
}

export const PACK_THEMES = [
  { id: 'ocean-prism', name: '深海星曜典藏盒', sub: '全 500 位古今中外 · 含全部 30 位 SP 至尊', badge: '全系列', filter: null as FigureCategory[] | null, accent: '#1e3a5f', gradient: 'linear-gradient(135deg, rgba(15,23,42,0.86), rgba(30,58,95,0.78), rgba(56,189,248,0.42))' },
  { id: 'stage-trend', name: '暗夜潮音限定盒', sub: '说唱 / 足球 / 篮球 / 演艺 / 乐坛专场', badge: '潮流专场', filter: ['hiphop', 'football', 'basketball', 'cinema', 'music'] as FigureCategory[], accent: '#4c1d95', gradient: 'linear-gradient(135deg, rgba(24,18,43,0.88), rgba(76,29,149,0.72), rgba(244,63,94,0.38))' },
  { id: 'east-west-sage', name: '玉瓷雅集典藏盒', sub: '华夏古贤 / 世界群星 / 科学 / 艺术专场', badge: '人文专场', filter: ['cn_ancient', 'world_history', 'science', 'art', 'business_sport'] as FigureCategory[], accent: '#115e59', gradient: 'linear-gradient(135deg, rgba(15,41,46,0.84), rgba(17,94,89,0.72), rgba(217,119,6,0.38))' },
]
