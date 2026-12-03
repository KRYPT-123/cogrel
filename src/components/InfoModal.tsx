import { X, Mail, BookOpenCheck, Globe2, Sparkles, ShieldCheck } from 'lucide-react'
import type { InfoKind } from '../lib/ctx'
import { ModalShell } from './ModalShell'

export function InfoModal({ kind, onClose, onPublish }: { kind: InfoKind; onClose: () => void; onPublish: () => void }) {
  const isGuide = kind === 'guide'
  return (
    <ModalShell open={Boolean(kind)} onClose={onClose} maxWidthClass="max-w-[560px]" ariaLabel={isGuide ? '投稿与发布须知' : '关于 Cogrel'}>
      <div className="overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="brand-gradient grid size-9 place-items-center rounded-xl text-white shadow">
              {isGuide ? <BookOpenCheck className="size-4" /> : <Globe2 className="size-4" />}
            </span>
            <div>
              <h2 className="text-[18px] font-bold text-ink">
                {isGuide ? 'Cogrel · 投稿与发布须知' : '关于 Cogrel'}
              </h2>
              <p className="text-[12.5px] text-mute">
                东西方交流与跨境服务平台 · 开放知识发布中心
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="关闭" className="press grid size-8 place-items-center rounded-full text-mute hover:bg-sky-900/[0.06] hover:text-ink">
            <X className="size-4" />
          </button>
        </div>

        {isGuide ? (
          <div className="mt-5 space-y-3.5 text-[14px] leading-relaxed text-ink-2">
            <div className="rounded-2xl bg-sky-50/70 p-4 ring-1 ring-sky-900/[0.06]">
              <p className="flex items-center gap-1.5 font-semibold text-ink"><Sparkles className="size-4 text-east" /> 1. 什么内容适合发布？</p>
              <p className="mt-1 text-[13px] text-mute">
                只要与知识、经验、观察或创意想法有关，任何人都可以公开发布：涵盖东西文化、跨境电商、留学教育、语言学习、法律税务、海外生活、职场商务与科技前沿。
              </p>
            </div>
            <div className="rounded-2xl bg-sky-50/70 p-4 ring-1 ring-sky-900/[0.06]">
              <p className="flex items-center gap-1.5 font-semibold text-ink"><Mail className="size-4 text-west" /> 2. 真实点赞、收藏与邮箱直连</p>
              <p className="mt-1 text-[13px] text-mute">
                所有点赞、收藏、浏览、评论和投稿信件均真实写入服务器数据库。读者可通过邮件客户端或站内直投联系作者，作者可在「收件箱与通知」实时查收全部反馈。
              </p>
            </div>
            <div className="rounded-2xl bg-sky-50/70 p-4 ring-1 ring-sky-900/[0.06]">
              <p className="flex items-center gap-1.5 font-semibold text-ink"><ShieldCheck className="size-4 text-jade" /> 3. 社区约定</p>
              <p className="mt-1 text-[13px] text-mute">
                请尊重原创并注明来源，涉及法律、税务、签证等实务建议标明适用时间与地区。已发布的作品可在「我的发布」随时管理或删除。
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-3.5 text-[14px] leading-relaxed text-ink-2">
            <p>
              <b className="text-ink">Cogrel（东西方交流与跨境服务平台）</b> 是一个面向全球中文与多语种用户的公开知识发布与作品展示空间，支持中文、English、日本語、Français 四语实时切换。
            </p>
            <p>
              我们以海洋与潮汐为灵感，把散落在世界各地的真实经验——无论是伦敦茶会、欧盟合规清单、巴黎租房实录还是外企面试方法——汇聚成一片清澈、舒畅的开放水域。
            </p>
            <p>
              在这里，每一次发布、点赞、收藏、评论与邮件来信都真实留存并触达彼此。
            </p>
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button onClick={onClose} className="press h-9 rounded-full px-4 text-[13px] text-ink-2 hover:bg-sky-900/[0.05]">
            关闭
          </button>
          <button
            onClick={() => { onClose(); onPublish() }}
            className="press brand-gradient h-9 rounded-full px-5 text-[13px] font-semibold text-white shadow"
          >
            立即发布一篇作品
          </button>
        </div>
      </div>
    </ModalShell>
  )
}
