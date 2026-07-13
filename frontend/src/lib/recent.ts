/** Recently-viewed titles, kept in localStorage (newest first, max 14). */

export interface RecentEntry {
  to: string
  title: string
  cover: string | null
  category: string
}

const KEY = 'scavy.recentlyViewed'

export function pushRecent(entry: RecentEntry) {
  try {
    const list: RecentEntry[] = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    const next = [entry, ...list.filter((e) => e.to !== entry.to)].slice(0, 14)
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch { /* storage unavailable — fine */ }
}

export function readRecent(): RecentEntry[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]')
  } catch {
    return []
  }
}
