import { createContext, useContext, useCallback, useEffect, useState } from 'react'
import { apiGet, apiPatch, apiPost } from './client'
import type {
  Card, CategoriesResponse, CategoryConfig, GameAnalytics,
  ItemDetail, PostDetail, PostSummary, SavedItem,
} from '../types'

/** Generic "fetch JSON on mount / when the URL changes" hook. */
export function useFetch<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(Boolean(url))
  const [error, setError] = useState<string | null>(null)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    if (!url) return
    let alive = true
    setLoading(true)
    setError(null)
    apiGet<T>(url)
      .then((d) => alive && setData(d))
      .catch((e: Error) => alive && setError(e.message))
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [url, nonce])

  const refresh = useCallback(() => setNonce((n) => n + 1), [])
  return { data, loading, error, refresh }
}

/* Categories are fetched once in App and shared via context. */
export const CategoriesContext = createContext<CategoriesResponse | null>(null)

export function useCategories(): CategoriesResponse | null {
  return useContext(CategoriesContext)
}

export function useCategoryConfig(slug: string | undefined): CategoryConfig | null {
  const cats = useCategories()
  if (!cats || !slug) return null
  if (slug === 'mystic') return cats.mystic
  return cats.categories.find((c) => c.slug === slug) ?? null
}

export function useCards(category: string, q: string) {
  const url = `/api/${category}/${q ? `?q=${encodeURIComponent(q)}` : ''}`
  return useFetch<{ q: string; cards: Card[] }>(url)
}

export function useCollection(category: string, enabled: boolean) {
  return useFetch<{ items: SavedItem[] }>(enabled ? `/api/${category}/collection/` : null)
}

export function useItemDetail(category: string, extId: string) {
  return useFetch<ItemDetail>(`/api/${category}/${extId}/`)
}

export function saveItem(category: string, extId: string) {
  return apiPost<{ item: SavedItem; message: string }>(`/api/${category}/${extId}/save/`)
}

export function useSavedItem(category: string, id: string) {
  return useFetch<{ item: SavedItem }>(`/api/${category}/saved/${id}/`)
}

export function updateItem(id: number, data: { rating?: number | null; review?: string }) {
  return apiPatch<{ item: SavedItem }>(`/api/items/${id}/`, data)
}

export function useStats() {
  return useFetch<{ counts: Record<string, number>; posts: number }>('/api/stats/')
}

export function useGamesAnalytics() {
  return useFetch<{ games: GameAnalytics[] }>('/api/games/analytics/')
}

export function usePosts(kind: string) {
  return useFetch<{ posts: PostSummary[] }>(`/api/posts/?kind=${encodeURIComponent(kind)}`)
}

export function usePost(slug: string) {
  return useFetch<{ post: PostDetail }>(`/api/posts/${slug}/`)
}

export function createPost(data: {
  kind: string
  title: string
  content: string
  tags: string
  attrs?: Record<string, string>
}) {
  return apiPost<{ post: PostDetail; message: string }>('/api/posts/', data)
}
