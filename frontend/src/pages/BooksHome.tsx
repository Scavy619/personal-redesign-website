import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, LinearScale, Tooltip } from 'chart.js'
import { Bar, Doughnut } from 'react-chartjs-2'
import { useFetch } from '../api/hooks'
import { Loading, Notice } from '../components/shared/Notice'
import { SubTabs } from '../components/shared/SubTabs'
import { Reveal } from '../ui/Reveal'
import { NAV, savedItemLink } from '../nav'
import { RATING_BANDS, authorsOf, bandOf, genreOf, ratingOf } from '../lib/bookGenres'
import type { SavedItem } from '../types'
import styles from './BooksHome.module.css'

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip)

const booksTabs = NAV.find((g) => g.label === 'Books')!.subtabs!

/** Pin a title as "reading now"; otherwise the top-rated documented book leads. */
const READING_NOW: string | null = null

export function BooksHome() {
  const { data, loading, error } = useFetch<{ items: SavedItem[] }>('/api/books/collection/?all=1')
  const items = useMemo(() => data?.items ?? [], [data])

  const rated = useMemo(
    () => items.filter((b) => ratingOf(b) != null).sort((a, b) => (ratingOf(b) ?? 0) - (ratingOf(a) ?? 0)),
    [items],
  )

  const hero = useMemo(() => {
    if (!items.length) return null
    if (READING_NOW) {
      const pinned = items.find((b) => b.title.toLowerCase() === READING_NOW!.toLowerCase())
      if (pinned) return pinned
    }
    return rated.find((b) => b.cover_url && b.summary) ?? items[0]
  }, [items, rated])

  /** Best rated, shown with real detail. */
  const best = useMemo(() => rated.filter((b) => b.id !== hero?.id).slice(0, 6), [rated, hero])

  const bandCounts = useMemo(
    () => RATING_BANDS.map((band) => ({
      band,
      books: rated.filter((b) => bandOf(ratingOf(b)!).key === band.key),
    })).filter((g) => g.books.length > 0),
    [rated],
  )

  const genreCounts = useMemo(() => {
    const map = new Map<string, { label: string; color: string; books: SavedItem[] }>()
    for (const b of items) {
      const g = genreOf(b)
      if (!map.has(g.key)) map.set(g.key, { label: g.label, color: g.color, books: [] })
      map.get(g.key)!.books.push(b)
    }
    return [...map.values()].sort((a, b) => b.books.length - a.books.length)
  }, [items])

  const avg = rated.length ? rated.reduce((s, b) => s + (ratingOf(b) ?? 0), 0) / rated.length : 0

  if (loading) return <Loading />
  if (error) return <Notice>{error}</Notice>

  const heroRating = hero ? ratingOf(hero) : null
  const heroAuthors = hero ? authorsOf(hero) : []

  const chartOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { enabled: true } },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#94a3b8', font: { size: 11 } } },
      y: { grid: { color: 'rgba(255,255,255,0.06)' }, ticks: { color: '#94a3b8', stepSize: 5 }, beginAtZero: true },
    },
  }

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
              <span className={styles.kicker}>{READING_NOW ? 'Reading now' : 'Top of the shelf'}</span>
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

      {/* ── Analytics ── */}
      <Reveal>
        <h2 className={styles.h2}>Collection analytics</h2>
        <div className={styles.stats}>
          <div className={styles.stat}><b>{items.length}</b><span>books</span></div>
          <div className={styles.stat}><b>{rated.length}</b><span>rated</span></div>
          <div className={styles.stat}><b>{avg ? avg.toFixed(2) : '—'}</b><span>average score</span></div>
          <div className={styles.stat}><b>{genreCounts.length}</b><span>genres</span></div>
        </div>

        <div className={styles.charts}>
          <div className={styles.chartCard}>
            <h3 className={styles.chartTitle}>Ratings distribution</h3>
            <div className={styles.chartBox}>
              <Bar
                options={chartOpts}
                data={{
                  labels: bandCounts.map((g) => g.band.label),
                  datasets: [{
                    data: bandCounts.map((g) => g.books.length),
                    backgroundColor: bandCounts.map((g) => g.band.color),
                    borderRadius: 6,
                  }],
                }}
              />
            </div>
          </div>

          <div className={styles.chartCard}>
            <h3 className={styles.chartTitle}>By genre</h3>
            <div className={styles.chartBox}>
              <Doughnut
                options={{
                  responsive: true, maintainAspectRatio: false, cutout: '58%',
                  plugins: { legend: { position: 'right', labels: { color: '#a9b2c1', boxWidth: 11, font: { size: 11 } } } },
                }}
                data={{
                  labels: genreCounts.map((g) => g.label),
                  datasets: [{
                    data: genreCounts.map((g) => g.books.length),
                    backgroundColor: genreCounts.map((g) => g.color),
                    borderColor: 'rgba(8,7,12,0.9)', borderWidth: 2,
                  }],
                }}
              />
            </div>
          </div>
        </div>
      </Reveal>

      {/* ── Best rated, with detail ── */}
      {best.length > 0 && (
        <Reveal>
          <div className={styles.rowHead}>
            <h2 className={styles.h2}>Best rated</h2>
            <Link className={styles.more} to="/books/library">All books →</Link>
          </div>
          <div className={styles.bestGrid}>
            {best.map((b) => {
              const r = ratingOf(b)!
              const g = genreOf(b)
              const auth = authorsOf(b)
              return (
                <Link key={b.id} to={savedItemLink('books', b)} className={styles.bestCard}>
                  {b.cover_url
                    ? <img className={styles.bestCover} src={b.cover_url} alt="" loading="lazy" />
                    : <div className={styles.bestNoCover}>📚</div>}
                  <div className={styles.bestBody}>
                    <span className={styles.bestGenre} style={{ color: g.color, borderColor: `${g.color}55` }}>{g.label}</span>
                    <h3 className={styles.bestTitle}>{b.title}</h3>
                    {auth.length > 0 && <p className={styles.bestAuthor}>{auth.join(', ')}</p>}
                    <div className={styles.bestScore}>
                      <b>{r.toFixed(2)}</b><span>/5</span>
                      <span className={styles.bestStars}>{'★'.repeat(Math.round(r))}</span>
                    </div>
                    {b.summary && <p className={styles.bestSummary}>{b.summary}</p>}
                  </div>
                </Link>
              )
            })}
          </div>
        </Reveal>
      )}

      {/* ── Segregated by rating band ── */}
      <Reveal>
        <h2 className={styles.h2}>By rating</h2>
        {bandCounts.map((g) => (
          <div key={g.band.key} className={styles.group}>
            <h3 className={styles.groupTitle}>
              <span className={styles.dot} style={{ background: g.band.color }} />
              {g.band.label}
              <span className={styles.count}>{g.books.length}</span>
            </h3>
            <div className={styles.shelf}>
              {g.books.filter((b) => b.cover_url).slice(0, 10).map((b) => (
                <Link key={b.id} to={savedItemLink('books', b)} className={styles.spine}>
                  <img src={b.cover_url} alt={b.title} loading="lazy" />
                  <span className={styles.spineScore}>{ratingOf(b)?.toFixed(1)}</span>
                  <span className={styles.spineTitle}>{b.title}</span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </Reveal>

      {/* ── Segregated by genre ── */}
      <Reveal>
        <h2 className={styles.h2}>By genre</h2>
        {genreCounts.filter((g) => g.books.some((b) => b.cover_url)).map((g) => (
          <div key={g.label} className={styles.group}>
            <h3 className={styles.groupTitle}>
              <span className={styles.dot} style={{ background: g.color }} />
              {g.label}
              <span className={styles.count}>{g.books.length}</span>
            </h3>
            <div className={styles.shelf}>
              {g.books.filter((b) => b.cover_url).slice(0, 10).map((b) => {
                const r = ratingOf(b)
                return (
                  <Link key={b.id} to={savedItemLink('books', b)} className={styles.spine}>
                    <img src={b.cover_url} alt={b.title} loading="lazy" />
                    {r != null && <span className={styles.spineScore}>{r.toFixed(1)}</span>}
                    <span className={styles.spineTitle}>{b.title}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </Reveal>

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
