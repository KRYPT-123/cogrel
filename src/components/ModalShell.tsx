import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'

const BACKDROP_STYLE: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  zIndex: 9999,
  backgroundColor: 'rgba(15, 19, 32, 0.54)',
  backdropFilter: 'blur(8px)',
  WebkitBackdropFilter: 'blur(8px)',
}

const MODAL_SURFACE_STYLE: React.CSSProperties = {
  background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.97), rgba(248, 249, 253, 0.94))',
  backdropFilter: 'blur(28px) saturate(1.8)',
  WebkitBackdropFilter: 'blur(28px) saturate(1.8)',
  border: '1px solid rgba(255, 255, 255, 0.96)',
  boxShadow: '0 32px 72px -18px rgba(15, 19, 32, 0.45), 0 1px 0 rgba(255, 255, 255, 0.96) inset',
  // Keep light glass modal text crisp even if user picks white canvas text for a dark wallpaper
  ['--color-ink' as string]: '#0b1f33',
  ['--color-ink-2' as string]: '#284663',
  ['--color-mute' as string]: '#5a7794',
  color: '#0b1f33',
  textShadow: 'none',
}

type ModalProps = {
  open: boolean
  onClose: () => void
  maxWidthClass?: string
  ariaLabel: string
  children: React.ReactNode
}

export function ModalShell({ open, onClose, maxWidthClass = 'max-w-[700px]', ariaLabel, children }: ModalProps) {
  useEffect(() => {
    if (!open) return
    const prev = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => {
      document.documentElement.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          key="modal-backdrop"
          style={BACKDROP_STYLE}
          onClick={onClose}
          className="flex items-center justify-center p-3 sm:p-5"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            style={MODAL_SURFACE_STYLE}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-[26px] outline-none ${maxWidthClass}`}
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export function DrawerShell({ open, onClose, ariaLabel, children }: { open: boolean; onClose: () => void; ariaLabel: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return
    const prev = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => {
      document.documentElement.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          key="drawer-backdrop"
          style={BACKDROP_STYLE}
          onClick={onClose}
          className="flex justify-start lg:hidden"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            style={MODAL_SURFACE_STYLE}
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="h-dvh w-[272px] max-w-[85vw] overflow-hidden border-y-0 border-l-0 outline-none"
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
