import { useEffect, useState } from 'react'
import { Clock, ArrowLeftRight, Mail, Copy, Sun, Moon, Send } from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '../lib/ctx'

const CITIES = [
  { name: '北京 / 上海', en: 'Beijing', tz: 'Asia/Shanghai', code: 'CST' },
  { name: '东京', en: 'Tokyo', tz: 'Asia/Tokyo', code: 'JST' },
  { name: '伦敦', en: 'London', tz: 'Europe/London', code: 'GMT/BST' },
  { name: '巴黎', en: 'Paris', tz: 'Europe/Paris', code: 'CET' },
  { name: '法兰克福', en: 'Frankfurt', tz: 'Europe/Berlin', code: 'CET' },
  { name: '纽约', en: 'New York', tz: 'America/New_York', code: 'EST' },
]

// Approximate reference mid-market rates relative to 1 USD
const RATES: Record<string, { label: string; symbol: string; perUsd: number }> = {
  CNY: { label: '人民币 CNY', symbol: '¥', perUsd: 7.24 },
  USD: { label: '美元 USD', symbol: '$', perUsd: 1 },
  EUR: { label: '欧元 EUR', symbol: '€', perUsd: 0.92 },
  GBP: { label: '英镑 GBP', symbol: '£', perUsd: 0.78 },
  JPY: { label: '日元 JPY', symbol: '¥', perUsd: 151.5 },
  HKD: { label: '港币 HKD', symbol: 'HK$', perUsd: 7.78 },
}

const TEMPLATES = [
  {
    id: 'contrib',
    name: '知识投稿信（中英双语）',
    subject: '【Cogrel 投稿】希望与您交流并投稿',
    body: `你好，\n\n我在 Cogrel（东西方交流与跨境服务平台）阅读了您的分享，深受启发。我目前正在整理一篇相关主题的实践文章，希望向您投稿或探讨联合发布的可能。\n\nHello,\nI read your piece on Cogrel and found it deeply insightful. I am preparing a related practical article and would love to submit a draft or collaborate with you.\n\n期待您的回复 / Looking forward to hearing from you,\n[您的署名]`,
  },
  {
    id: 'trade',
    name: '跨境品牌合作询盘',
    subject: 'Partnership Inquiry via Cogrel — Cross-Border Collaboration',
    body: `Dear Partner,\n\nWe discovered your expertise on Cogrel (East–West Exchange Platform). Our team operates cross-border consumer products targeting EU/US markets, and we would love to schedule a 20-minute intro call to discuss potential collaboration.\n\nBest regards,\n[Your Name & Company]`,
  },
  {
    id: 'study',
    name: '海外高校留学套磁信',
    subject: 'Prospective Graduate Applicant — Research Interest Inquiry',
    body: `Dear Professor [Last Name],\n\nI am writing to express my strong interest in joining your research group for the upcoming Fall intake. I recently read your work on [Topic] and would greatly appreciate the opportunity to share my CV and discuss potential fit.\n\nSincerely,\n[Your Name]`,
  },
  {
    id: 'event',
    name: '跨文化沙龙 / 语言交换邀请',
    subject: '【Cogrel 交流邀请】东西方线上茶话会与语言交换',
    body: `你好！\n\n诚邀你参加本周六晚 20:00（北京时间）/ 12:00（伦敦时间）举办的 Cogrel 东西方线上交流会。本期主题为「在异国安家的第一年」。\n\n回复本邮件即可获取线上会议室链接！`,
  },
]

export function ServicesPage() {
  const { t, lang } = useApp()
  const [now, setNow] = useState(() => new Date())
  const [amount, setAmount] = useState('1000')
  const [from, setFrom] = useState('CNY')
  const [to, setTo] = useState('EUR')
  const [tplId, setTplId] = useState(TEMPLATES[0].id)
  const [toEmail, setToEmail] = useState('')
  const [subject, setSubject] = useState(TEMPLATES[0].subject)
  const [body, setBody] = useState(TEMPLATES[0].body)

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const num = Number(amount) || 0
  const converted = (num / RATES[from].perUsd) * RATES[to].perUsd
  const unitRate = RATES[to].perUsd / RATES[from].perUsd

  const pickTpl = (id: string) => {
    const found = TEMPLATES.find((x) => x.id === id) ?? TEMPLATES[0]
    setTplId(found.id)
    setSubject(found.subject)
    setBody(found.body)
  }

  const copyBody = async () => {
    try {
      await navigator.clipboard.writeText(`${subject}\n\n${body}`)
      toast.success('邮件主题与正文已复制到剪贴板')
    } catch {
      toast.error('复制失败')
    }
  }

  return (
    <section className="mx-auto max-w-[1280px] space-y-6 pb-16 pt-3">
      <div>
        <h1 className="font-display text-[30px] font-bold tracking-tight text-ink sm:text-[34px]">
          {t.servicesPage.title}
        </h1>
        <p className="mt-1.5 max-w-[680px] text-[14px] text-mute">{t.servicesPage.desc}</p>
      </div>

      {/* 1. Live Global City Clocks */}
      <div className="glass rounded-[26px] p-5 sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 text-[16px] font-bold text-ink">
          <Clock className="size-4.5 text-east" /> {t.servicesPage.clockTitle}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CITIES.map((c) => {
            const timeStr = new Intl.DateTimeFormat('en-GB', { timeZone: c.tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(now)
            const dateStr = new Intl.DateTimeFormat('zh-CN', { timeZone: c.tz, month: 'numeric', day: 'numeric', weekday: 'short' }).format(now)
            const hour = Number(timeStr.slice(0, 2))
            const isDay = hour >= 7 && hour < 19
            return (
              <div key={c.tz} className="glass-soft rounded-2xl p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-semibold text-ink">{lang === 'zh' ? c.name : c.en}</span>
                  {isDay ? <Sun className="size-3.5 text-amber-500" /> : <Moon className="size-3.5 text-indigo-500" />}
                </div>
                <p className="mt-2 font-mono text-[20px] font-bold tracking-tight tabular-nums text-ink">{timeStr}</p>
                <p className="mt-0.5 text-[11px] text-mute">{dateStr} · {c.code}</p>
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 2. Currency Converter */}
        <div className="glass rounded-[26px] p-5 sm:p-6 lg:col-span-5">
          <h2 className="mb-4 flex items-center gap-2 text-[16px] font-bold text-ink">
            <ArrowLeftRight className="size-4.5 text-east" /> {t.servicesPage.fxTitle}
          </h2>
          <div className="space-y-3.5">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-mute">金额与原币种</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="h-11 flex-1 rounded-xl border border-sky-900/10 bg-white/85 px-3.5 text-[16px] font-semibold tabular-nums text-ink outline-none focus:border-east"
                />
                <select
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="h-11 rounded-xl border border-sky-900/10 bg-white/85 px-3 text-[13.5px] font-medium text-ink outline-none"
                >
                  {Object.entries(RATES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => { setFrom(to); setTo(from) }}
                className="press glass-soft inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12.5px] font-medium text-east hover:bg-white"
              >
                <ArrowLeftRight className="size-3.5" /> 互换币种
              </button>
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-mute">目标币种</label>
              <select
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="h-11 w-full rounded-xl border border-sky-900/10 bg-white/85 px-3 text-[13.5px] font-medium text-ink outline-none"
              >
                {Object.entries(RATES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-sky-50/90 to-blue-50/75 p-4 ring-1 ring-sky-500/15">
              <p className="text-[12px] text-mute">换算结果</p>
              <p className="mt-1 text-[28px] font-bold tracking-tight tabular-nums text-ink">
                {RATES[to].symbol} {converted.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </p>
              <p className="mt-1 text-[12px] tabular-nums text-east">
                1 {from} ≈ {unitRate.toFixed(4)} {to}
              </p>
            </div>
            <p className="text-[11.5px] leading-relaxed text-mute">{t.servicesPage.fxNote}</p>
          </div>
        </div>

        {/* 3. Bilingual Email Template Studio */}
        <div className="glass rounded-[26px] p-5 sm:p-6 lg:col-span-7">
          <h2 className="mb-3.5 flex items-center gap-2 text-[16px] font-bold text-ink">
            <Mail className="size-4.5 text-east" /> {t.servicesPage.tplTitle}
          </h2>
          <div className="mb-3.5 flex flex-wrap gap-1.5">
            {TEMPLATES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => pickTpl(item.id)}
                className={`press h-8 rounded-full px-3 text-[12.5px] font-medium ${
                  tplId === item.id ? 'bg-[#0b1f33] text-white shadow-sm' : 'bg-white/45 text-ink ring-1 ring-white/60 hover:bg-white/70'
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                value={toEmail}
                onChange={(e) => setToEmail(e.target.value)}
                placeholder="收件人邮箱（选填，例如 partner@company.com）"
                className="h-10 rounded-xl border border-sky-900/10 bg-white/85 px-3 text-[13.5px] text-ink outline-none focus:border-east"
              />
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="邮件主题"
                className="h-10 rounded-xl border border-sky-900/10 bg-white/85 px-3 text-[13.5px] text-ink outline-none focus:border-east"
              />
            </div>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={7}
              className="w-full rounded-xl border border-sky-900/10 bg-white/85 p-3 text-[13.5px] leading-relaxed text-ink-2 outline-none focus:border-east"
            />
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button type="button" onClick={copyBody} className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-medium text-ink ring-1 ring-sky-900/10 hover:bg-sky-50">
                <Copy className="size-3.5 text-east" /> {t.servicesPage.copyTpl}
              </button>
              <a
                href={`mailto:${encodeURIComponent(toEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
                className="press brand-gradient inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold text-white shadow"
              >
                <Send className="size-3.5" /> {t.servicesPage.openMailTpl}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
