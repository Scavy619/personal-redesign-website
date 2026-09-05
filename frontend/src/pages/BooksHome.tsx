import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useFetch } from '../api/hooks'
import { Loading, Notice } from '../components/shared/Notice'
import { SubTabs } from '../components/shared/SubTabs'
import { Reveal } from '../ui/Reveal'
import { NAV, savedItemLink } from '../nav'
import type { SavedItem } from '../types'
import styles from './BooksHome.module.css'

const booksTabs = NAV.find((g) => g.label === 'Books')!.subtabs!

/* Set to a book title to pin it as "currently reading".
   Leave null and the best-documented top-rated book is featured instead. */
const READING_NOW: string | null = null

function ratingOf(b: SavedItem): number | null {
  const raw = b.attrs?.Rating
  if (typeof raw !== 'string') return null
  const n = Number.parseFloat(raw.split('/')[0])
  return Number.isFinite(n) ? n : null
}
function listOf(b: SavedItem, k: string): string[] {
  const v = b.attrs?.[k]
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
}

export function BooksHome() {
  const { data, loading, error } = useFetch<{ items: SavedItem[] }>('/api/books/collection/?all=1')
  const items = useMemo(() => data?.items ?? [], [data])

  const hero = useMemo(() => {
    if (!items.length) return null
    if (READING_NOW) {
      const pinned = items.find((b) => b.title.toLowerCase() === READING_NOW!.toLowerCase())
      if (pinned) return pinned
    }
    const rich = items.filter((b) => b.cover_url && b.summary && ratingOf(b) != null)
    rich.sort((a, b) => (ratingOf(b) ?? 0) - (ratingOf(a) ?? 0))
    return rich[0] ?? items[0]
  }, [items])

  const topRated = useMemo(
    () =>
      items
        .filter((b) => b.cover_url && ratingOf(b) != null && b.id !== hero?.id)
        .sort((a, b) => (ratingOf(b) ?? 0) - (ratingOf(a) ?? 0))
        .slice(0, 8),
    [items, hero],
  )

  const recent = useMemo(
    () => items.filter((b) => b.cover_url && b.id !== hero?.id).slice(0, 8),
    [items, hero],
  )

  const rated = items.filter((b) => ratingOf(b) != null).length
  const withSummary = items.filter((b) => b.summary).length

  if (loading) return <Loading />
  if (error) return <Notice>{error}</Notice>

  const heroRating = hero ? ratingOf(hero) : null
  const heroAuthors = hero ? listOf(hero, 'Authors') : []

  return (
    <>
      <SubTabs tabs={booksTabs} />

      {hero && (
        <section className={styles.hero}>
          {hero.cover_url && <img className={styles.heroBg} src={hero.cover_url} alt="" aria-hidden="true" />}
          <div className={styles.heroScrim} aria-hidden="true" />
          <div className={styles.heroInner}>
            {hero.cover_url && <img className={styles.heroCover} src={hero.cover_url} alt={hero.title} />}
            <div className={styles.heroBody}>
              <span className={styles.kicker}>{READING_NOW ? 'Reading now' : 'From the shelf'}</span>
              <h1 className={styles.heroTitle}>{hero.title}</h1>
              {heroAuthors.length > 0 && <p className={styles.heroAuthor}>{heroAuthors.join(', ')}</p>}
              {heroRating != null && (
                <div className={styles.heroRating}>
                  <b>{heroRating.toFixed(2)}</b><span>/5</span>
                  <span className={styles.src}>Open Library</span>
                </div>
              )}
              {hero.summary && <p className={styles.heroSummary}>{hero.summary}</p>}
              <div className={styles.actions}>
                <Link className={styles.primary} to={savedItemLink('books', hero)}>Open this book</Link>
                <Link className={styles.ghost} to="/books/library">Browse the library</Link>
              </div>
            </div>
          </div>
        </section>
      )}

      <Reveal>
        <div className={styles.stats}>
          <div className={styles.stat}><b>{items.length}</b><span>books collected</span></div>
          <div className={styles.stat}><b>{rated}</b><span>with ratings</span></div>
          <div className={styles.stat}><b>{withSummary}</b><span>with summaries</span></div>
        </div>
      </Reveal>

      {topRated.length > 0 && (
        <Reveal>
          <div className={styles.rowHead}>
            <h2 className={styles.h2}>Highest rated</h2>
            <Link className={styles.more} to="/books/library">All books →</Link>
          </div>
          <div className={styles.shelf}>
            {topRated.map((b) => (
              <Link key={b.id} to={savedItemLink('books', b)} className={styles.spine}>
                <img src={b.cover_url} alt={b.title} loading="lazy" />
                <span className={styles.spineScore}>{ratingOf(b)?.toFixed(1)}</span>
                <span className={styles.spineTitle}>{b.title}</span>
              </Link>
            ))}
          </div>
        </Reveal>
      )}

      {recent.length > 0 && (
        <Reveal>
          <h2 className={styles.h2}>Recently added</h2>
          <div className={styles.shelf}>
            {recent.map((b) => (
              <Link key={b.id} to={savedItemLink('books', b)} className={styles.spine}>
                <img src={b.cover_url} alt={b.title} loading="lazy" />
                <span className={styles.spineTitle}>{b.title}</span>
              </Link>
            ))}
          </div>
        </Reveal>
      )}

      <Reveal>
        <h2 className={styles.h2}>Go deeper</h2>
        <div className={styles.jump}>
          <Link to="/books/library" className={styles.jumpCard}>
            <span className={styles.jumpIcon}>🏛️</span>
            <b>Library</b>
            <span>All {items.length} books with ratings, summaries and subjects</span>
          </Link>
          <Link to="/books/notes" className={styles.jumpCard}>
            <span className={styles.jumpIcon}>📝</span>
            <b>Notes</b>
            <span>Longer write-ups on what I have been reading</span>
          </Link>
        </div>
      </Reveal>
    </>
  )
}

export default BooksHome
