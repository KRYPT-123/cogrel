import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { Lang } from './i18n'

export const cn = (...v: ClassValue[]) => twMerge(clsx(v))

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key)
    return v ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}
const cache = new Map<string, unknown>()
function useLocal<T>(key: string, fallback: T) {
  const get = () => {
    if (!cache.has(key)) cache.set(key, read(key, fallback))
    return cache.get(key) as T
  }
  const value = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb) },
    get,
    () => fallback,
  )
  const set = useCallback((next: T | ((prev: T) => T)) => {
    const prev = (cache.has(key) ? cache.get(key) : read(key, fallback)) as T
    const v = typeof next === 'function' ? (next as (p: T) => T)(prev) : next
    cache.set(key, v)
    try { localStorage.setItem(key, JSON.stringify(v)) } catch {}
    emit()
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return [value, set] as const
}

export type Profile = { name: string; email: string; bio: string }
export type WallpaperState = { preset: string; customUrl: string; veil: number }
export type TextColorState = { primary: string; secondary: string; shadow: boolean }
export type PetKind = 'whale' | 'jelly' | 'otter'
export type PetState = { enabled: boolean; kind: PetKind; x: number; y: number; mood: number; minimized: boolean }

export const DEFAULT_TEXT_COLORS: TextColorState = { primary: '#0b1f33', secondary: '#5a7794', shadow: false }

export const useProfile = () => useLocal<Profile>('dxh:profile', { name: '', email: '', bio: '' })
export const useMine = () => useLocal<Record<string, string>>('dxh:mine', {})
export const useSaved = () => useLocal<string[]>('dxh:saved', [])
export const useLiked = () => useLocal<string[]>('dxh:liked', [])
export const useLang = () => useLocal<Lang>('cogrel:lang', 'zh')
export const useWallpaper = () => useLocal<WallpaperState>('cogrel:wallpaper', { preset: 'azure-glass', customUrl: '', veil: 12 })
export const useTextColors = () => useLocal<TextColorState>('cogrel:textcolors', DEFAULT_TEXT_COLORS)
export const usePet = () => useLocal<PetState>('cogrel:pet', { enabled: true, kind: 'whale', x: -1, y: -1, mood: 85, minimized: false })

export function useHashRoute() {
  const [hash, setHash] = useState(() => location.hash.slice(1) || '/')
  useEffect(() => {
    const on = () => setHash(location.hash.slice(1) || '/')
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return hash
}
export const go = (path: string) => { location.hash = path }

export const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[A-Za-z]{2,}$/
