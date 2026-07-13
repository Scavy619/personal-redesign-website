import { useMemo } from 'react'
import { useFetch } from '../../api/hooks'
import { savedItemLink } from '../../nav'
import type { SavedItem } from '../../types'
import { Shelf } from './Shelf'

function genresOf(it: { attrs: SavedItem['attrs'] }): string[] {
  const g = it.attrs?.Genres
  if (Array.isArray(g)) return g.map(String)
  return g ? String(g).split(',').map((s) => s.trim()) : []
}

/** "More like this" — same-genre titles from the user's own collection. */
export function RelatedRow({
  category, excludeId, genres, accent, title = 'More like this — from my collection',
}: {
  category: string
  excludeId?: number
  genres: string[]
  accent?: string
  title?: string
}) {
  const { data } = useFetch<{ items: SavedItem[] }>(`/api/${category}/collection/?all=1`)

  const related = useMemo(() => {
    if (!data || genres.length === 0) return []
    const want = new Set(genres.map((g) => g.toLowerCase()))
    return data.items
      .filter((it) => it.id !== excludeId && genresOf(it).some((g) => want.has(g.toLowerCase())))
      .slice(0, 14)
  }, [data, genres, excludeId])

  if (related.length === 0) return null
  return (
    <Shelf
      title={title}
      accent={accent}
      items={related.map((it) => ({
        key: it.id,
        to: savedItemLink(category, it),
        title: it.title,
        cover: it.cover_url || null,
        rating: it.rating,
      }))}
    />
  )
}
