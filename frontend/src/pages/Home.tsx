import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useCollection, useStats } from '../api/hooks'
import { Billboard, type BillboardSlide } from '../components/home/Billboard'
import { Shelf, type ShelfItem } from '../components/shared/Shelf'
import { SECTIONS, savedItemLink } from '../nav'
import type { SavedItem } from '../types'
import styles from './Home.module.css'

const SHELF_ORDER = ['games', 'movies', 'tv', 'tv-anime', 'manga', 'books', 'sports']

function toShelfItems(category: string, items: SavedItem[]): ShelfItem[] {
  return items.map((it) => ({
    key: it.id,
    to: savedItemLink(category, it),
    title: it.title,
    cover: it.cover_url || null,
    rating: it.rating,
  }))
}

export function Home() {
  const stats = useStats()
  const games = useCollection('games', true)
  const movies = useCollection('movies', true)
  const tv = useCollection('tv', true)
  const anime = useCollection('tv-anime', true)
  const manga = useCollection('manga', true)
  const books = useCollection('books', true)
  const sports = useCollection('sports', true)

  const byCategory: Record<string, SavedItem[]> = useMemo(() => ({
    games: games.data?.items ?? [],
    movies: movies.data?.items ?? [],
    tv: tv.data?.items ?? [],
    'tv-anime': anime.data?.items ?? [],
    manga: manga.data?.items ?? [],
    books: books.data?.items ?? [],
    sports: sports.data?.items ?? [],
  }), [games.data, movies.data, tv.data, anime.data, manga.data, books.data, sports.data])

  const slides: BillboardSlide[] = useMemo(() => {
    const out: BillboardSlide[] = []
    for (const cat of ['movies', 'tv', 'tv-anime', 'games', 'books']) {
      const sec = SECTIONS[cat]
      for (const it of byCategory[cat].filter((i) => i.cover_url).slice(0, 2)) {
        out.push({
          key: `${cat}-${it.id}`,
          to: savedItemLink(cat, it),
          title: it.title,
          image: it.cover_url,
          sectionLabel: sec.label,
          accent: sec.accent,
          subtitle: it.rating != null ? `My score: ${it.rating}/10` : null,
        })
      }
    }
    return out
  }, [byCategory])

  const ribbon = useMemo(() => {
    const c = stats.data?.counts ?? {}
    const parts = SHELF_ORDER
      .filter((cat) => c[cat])
      .map((cat) => ({ cat, n: c[cat], ...SECTIONS[cat] }))
    if (stats.data?.posts) parts.push({ cat: 'posts', n: stats.data.posts, base: '/blogs', label: 'Entries', accent: '#fb7185', icon: '✍️' })
    return parts
  }, [stats.data])

  return (
    <div className={styles.home}>
      <Billboard slides={slides} />

      {ribbon.length > 0 && (
        <motion.div
          className={styles.ribbon}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
        >
          {ribbon.map((r) => (
            <div key={r.cat} className={styles.stat} style={{ '--accent': r.accent } as React.CSSProperties}>
              <span className={styles.statIcon}>{r.icon}</span>
              <span className={styles.statN}>{r.n.toLocaleString()}</span>
              <span className={styles.statLabel}>{r.label}</span>
            </div>
          ))}
        </motion.div>
      )}

      {SHELF_ORDER.map((cat) => (
        <Shelf
          key={cat}
          title={`${SECTIONS[cat].icon} ${SECTIONS[cat].label}`}
          accent={SECTIONS[cat].accent}
          icon={SECTIONS[cat].icon}
          items={toShelfItems(cat, byCategory[cat])}
          seeAll={cat === 'games' ? '/games/titles' : SECTIONS[cat].base}
        />
      ))}
    </div>
  )
}
