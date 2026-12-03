import {
  Landmark, Ship, GraduationCap, Languages, Scale, Home, Briefcase, Cpu,
  FileText, MessageCircleQuestion, Sparkles, Compass, CalendarDays, type LucideIcon,
} from 'lucide-react'

export type CategoryId = 'culture' | 'trade' | 'study' | 'language' | 'law' | 'life' | 'career' | 'tech'
export type PostType = 'article' | 'qa' | 'experience' | 'guide' | 'event'

export const CATEGORIES: { id: CategoryId; label: string; desc: string; icon: LucideIcon; image: string; tint: string }[] = [
  { id: 'culture', label: '东西文化', desc: '节日、礼仪与人文对话', icon: Landmark, image: '/images/mod-culture.jpg', tint: '#0284c7' },
  { id: 'trade', label: '跨境电商', desc: '选品、物流与全球合规', icon: Ship, image: '/images/mod-trade.jpg', tint: '#1d4ed8' },
  { id: 'study', label: '留学教育', desc: '院校申请、课程与学术', icon: GraduationCap, image: '/images/mod-study.jpg', tint: '#4f46e5' },
  { id: 'language', label: '语言学习', desc: '双语方法、词句与互助', icon: Languages, image: '/images/mod-language.jpg', tint: '#0d9488' },
  { id: 'law', label: '法律税务', desc: '签证、报税与涉外合同', icon: Scale, image: '/images/mod-law.jpg', tint: '#0369a1' },
  { id: 'life', label: '海外生活', desc: '租房、医疗与异国安家', icon: Home, image: '/images/mod-life.jpg', tint: '#0891b2' },
  { id: 'career', label: '职场商务', desc: '外企求职、谈判与协作', icon: Briefcase, image: '/images/hero-banner.jpg', tint: '#0f766e' },
  { id: 'tech', label: '科技前沿', desc: 'AI、出海工具与趋势', icon: Cpu, image: '/images/post-3.jpg', tint: '#2563eb' },
]
export const catOf = (id: string) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0]

export const TYPES: { id: PostType; label: string; icon: LucideIcon; hint: string }[] = [
  { id: 'article', label: '知识文章', icon: FileText, hint: '写下你的标题，例如：如何向外国同事介绍春节' },
  { id: 'qa', label: '话题问答', icon: MessageCircleQuestion, hint: '提一个问题，或分享你对某个问题的回答' },
  { id: 'experience', label: '经验分享', icon: Sparkles, hint: '讲一段亲身经历：踩过的坑、做对的事' },
  { id: 'guide', label: '实用指南', icon: Compass, hint: '整理一份清单或流程，帮后来的人少走弯路' },
  { id: 'event', label: '活动招募', icon: CalendarDays, hint: '发布线上分享会、语言交换或线下沙龙' },
]
export const typeOf = (id: string) => TYPES.find((t) => t.id === id) ?? TYPES[0]

export const PROMPTS: { label: string; category: CategoryId; type: PostType; title: string; body: string }[] = [
  { label: '留学申请经验', category: 'study', type: 'experience', title: '我的留学申请复盘：', body: '申请方向与背景：\n\n时间线：\n\n最关键的一步：\n\n给后来者的建议：' },
  { label: '跨境合规速查', category: 'trade', type: 'guide', title: '跨境卖家必看：', body: '适用市场与品类：\n\n需要准备的材料：\n\n常见误区：\n\n参考来源：' },
  { label: '中西节日文化', category: 'culture', type: 'article', title: '当中国节日遇见西方节日：', body: '节日起源：\n\n东西方的相似与不同：\n\n在海外如何过这个节：' },
  { label: '海外租房攻略', category: 'life', type: 'guide', title: '在（城市）租房的完整清单', body: '所需材料：\n\n靠谱的平台：\n\n签约注意事项：\n\n入住后要办的事：' },
  { label: '外企面试准备', category: 'career', type: 'experience', title: '外企面试经验：', body: '岗位与公司类型：\n\n面试流程：\n\n被问到的问题：\n\n我的准备方法：' },
  { label: '语言学习方法', category: 'language', type: 'experience', title: '我是这样学（语言）的', body: '起点水平：\n\n每天的学习方法：\n\n推荐的资料：\n\n进步最快的阶段：' },
  { label: '海外报税常识', category: 'law', type: 'qa', title: '问：在（国家）工作需要怎样报税？', body: '我的情况：\n\n目前了解到的：\n\n想请教的问题：' },
  { label: '组织语言交换', category: 'language', type: 'event', title: '活动招募：中英语言交换角', body: '时间：\n\n地点 / 线上链接：\n\n适合谁参加：\n\n报名方式：请发邮件给我' },
]

export type WallpaperPreset = {
  id: string
  name: string
  nameEn: string
  image?: string
  preview: string
  bg: string
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'azure-glass',
    name: '蔚蓝液态海',
    nameEn: 'Azure Liquid',
    preview: 'linear-gradient(135deg, #d8f3ff 0%, #e8f5ff 45%, #cde4ff 100%)',
    bg: 'radial-gradient(1200px 640px at 80% -10%, rgba(56,189,248,0.38) 0%, transparent 60%), radial-gradient(950px 560px at 5% 8%, rgba(45,212,191,0.32) 0%, transparent 56%), radial-gradient(820px 540px at 50% 105%, rgba(96,165,250,0.32) 0%, transparent 60%), linear-gradient(180deg, #eff8fe 0%, #e4f2fb 52%, #edf6fc 100%)',
  },
  {
    id: 'pearl-tide',
    name: '晨雾珠贝',
    nameEn: 'Pearl Mist',
    preview: 'linear-gradient(135deg, #e0f7fa 0%, #f5f9ff 50%, #e3ecff 100%)',
    bg: 'radial-gradient(1000px 580px at 15% 0%, rgba(125,211,252,0.34) 0%, transparent 60%), radial-gradient(900px 540px at 85% 20%, rgba(165,180,252,0.28) 0%, transparent 55%), linear-gradient(180deg, #f4fafe 0%, #eaf3fb 100%)',
  },
  {
    id: 'ocean-horizon',
    name: '海平晨曦（实拍）',
    nameEn: 'Sunrise Sea',
    image: '/wallpapers/ocean-horizon.jpg',
    preview: 'url(/wallpapers/ocean-horizon.jpg) center/cover',
    bg: '#dfeef8',
  },
  {
    id: 'ocean-cove',
    name: '碧海珊瑚湾（实拍）',
    nameEn: 'Turquoise Cove',
    image: '/wallpapers/ocean-cove.jpg',
    preview: 'url(/wallpapers/ocean-cove.jpg) center/cover',
    bg: '#d7eef7',
  },
  {
    id: 'ocean-deep',
    name: '暮色太平洋（实拍）',
    nameEn: 'Pacific Dusk',
    image: '/wallpapers/ocean-deep.jpg',
    preview: 'url(/wallpapers/ocean-deep.jpg) center/cover',
    bg: '#e5ebf7',
  },
  {
    id: 'nordic-ice',
    name: '冰川极简白',
    nameEn: 'Glacier Glass',
    preview: 'linear-gradient(135deg, #f1f7fb 0%, #ffffff 55%, #e2eef7 100%)',
    bg: 'radial-gradient(1000px 540px at 60% 0%, rgba(186,230,253,0.45) 0%, transparent 60%), linear-gradient(180deg, #f8fcff 0%, #eef5fb 100%)',
  },
]
