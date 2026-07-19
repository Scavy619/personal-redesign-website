import { useMemo } from 'react'
import { useCollection, useFetch, useStats } from '../api/hooks'
import { Billboard, type BillboardSlide } from '../components/home/Billboard'
import { BentoStats } from '../components/home/BentoStats'
import { Magazine } from '../components/home/Magazine'
import { Carousel } from '../components/home/Carousel'
import { Masonry } from '../components/home/Masonry'
import { Bookshelf } from '../components/home/Bookshelf'
import { VerdictTimeline } from '../components/home/VerdictTimeline'
import { AboutTeaser, PortalTeasers, RecentlyViewed } from '../components/home/Teasers'
import { Shelf, type ShelfItem } from '../components/shared/Shelf'
import { ShelfSkeleton } from '../ui/Skeleton'
import { Reveal } from '../ui/Reveal'
import { SECTIONS, savedItemLink } from '../nav'
import type { SavedItem } from '../types'
import styles from './Home.module.css'

function toShelfItems(category: string, items: SavedItem[]): ShelfItem[] {
  return items.map((it) => ({
    key: it.id,
    to: savedItemLink(category, it),
    title: it.title,
    cover: it.cover_url || null,
    rating: it.rating,
  }))
}

const inProgress = (items: SavedItem[]) =>
  items.filter((i) => ['Playing', 'Watching', 'Reading'].includes(String(i.attrs['My status'] ?? '')))

export function Home() {
  const stats = useStats()
  const tracked = useFetch<{ items: SavedItem[] }>('/api/tracked/')
  const games = useCollection('games', true)
  const movies = useCollection('movies', true)
  const tv = useCollection('tv', true)
  const anime = useCollection('tv-anime', true)
  const manga = useCollection('manga', true)
  const books = useCollection('books', true)

  const byCat: Record<string, SavedItem[]> = useMemo(() => ({
    games: games.data?.items ?? [],
    movies: movies.data?.items ?? [],
    tv: tv.data?.items ?? [],
    'tv-anime': anime.data?.items ?? [],
    manga: manga.data?.items ?? [],
    books: books.data?.items ?? [],
  }), [games.data, movies.data, tv.data, anime.data, manga.data, books.data])

  const all = useMemo(() => Object.values(byCat).flat(), [byCat])
  const trackedItems = tracked.data?.items ?? []
  const continueRow = useMemo(() => inProgress(trackedItems), [trackedItems])
  const wishlist = useMemo(
    () => trackedItems.filter((i) => Boolean(i.attrs['Wishlist'])),
    [trackedItems],
  )

  const slides: BillboardSlide[] = useMemo(() => {
    const out: BillboardSlide[] = []
    for (const cat of ['movies', 'tv', 'tv-anime', 'games', 'books']) {
      const sec = SECTIONS[cat]
      for (const it of byCat[cat].filter((i) => i.cover_url).slice(0, 2)) {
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
  }, [byCat])

  return (
    <div className={styles.home}>
      <Billboard slides={slides} />

      {stats.data && (
        <Reveal>
          <BentoStats stats={stats.data} />
        </Reveal>
      )}

      <Reveal>
        <h2 className="section-title" style={{ '--accent': SECTIONS.games.accent } as React.CSSProperties}>
          🎮 The game vault
        </h2>
        {games.loading ? <ShelfSkeleton /> : (
          <Shelf title="" accent={SECTIONS.games.accent} icon="🎮"
            items={toShelfItems('games', byCat.games)} seeAll="/games/titles" />
        )}
      </Reveal>

      {byCat.movies.length > 0 && (
        <Reveal>
          <h2 className="section-title" style={{ '--accent': SECTIONS.movies.accent } as React.CSSProperties}>
            🎬 Screening room
          </h2>
          <Magazine category="movies" items={byCat.movies} accent={SECTIONS.movies.accent} />
        </Reveal>
      )}

      {byCat.tv.length > 0 && (
        <Reveal>
          <h2 className="section-title" style={{ '--accent': SECTIONS.tv.accent } as React.CSSProperties}>
            📺 On the box
          </h2>
          <Carousel category="tv" items={byCat.tv} accent={SECTIONS.tv.accent} />
        </Reveal>
      )}

      {(byCat['tv-anime'].length > 0 || byCat.manga.length > 0) && (
        <Reveal>
          <h2 className="section-title" style={{ '--accent': SECTIONS['tv-anime'].accent } as React.CSSProperties}>
            ⛩️ From the East
          </h2>
          <Masonry groups={[
            { category: 'tv-anime', items: byCat['tv-anime'], chip: 'Anime', accent: SECTIONS['tv-anime'].accent },
            { category: 'manga', items: byCat.manga, chip: 'Manga', accent: SECTIONS.manga.accent },
          ]} />
        </Reveal>
      )}

      {byCat.books.length > 0 && (
        <Reveal>
          <h2 className="section-title" style={{ '--accent': SECTIONS.books.accent } as React.CSSProperties}>
            📚 The reading nook
          </h2>
          <Bookshelf items={byCat.books} />
        </Reveal>
      )}

      {continueRow.length > 0 && (
        <Reveal>
          <Shelf title="▶ Continue" accent="#38bdf8"
            items={toShelfItems('', continueRow).map((s, i) => ({
              ...s, to: savedItemLink(continueRow[i].category, continueRow[i]),
            }))} />
        </Reveal>
      )}

      {wishlist.length > 0 && (
        <Reveal>
          <Shelf title="🌠 Wishlist" accent="#f472b6"
            items={wishlist.map((it) => ({
              key: it.id, to: savedItemLink(it.category, it),
              title: it.title, cover: it.cover_url || null,
            }))} />
        </Reveal>
      )}

      <RecentlyViewed />

      {all.some((i) => i.rating != null) && (
        <Reveal>
          <h2 className="section-title" style={{ '--accent': '#eab308' } as React.CSSProperties}>
            ⚖️ Latest verdicts
          </h2>
          <VerdictTimeline items={all} />
        </Reveal>
      )}

      <Reveal>
        <AboutTeaser />
      </Reveal>

      <Reveal>
        <PortalTeasers />
      </Reveal>
    </div>
  )
}
