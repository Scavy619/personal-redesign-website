import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useFetch } from '../api/hooks'
import { Loading, Notice } from '../components/shared/Notice'
import { SubTabs } from '../components/shared/SubTabs'
import { Reveal } from '../ui/Reveal'
import { NAV, savedItemLink } from '../nav'
import type { SavedItem } from '../types'
import styles from './BooksLibrary.module.css'

const booksTabs = NAV.find((g) => g.label === 'Books')!.subtabs!

/** "3.77/5" -> 3.77 ; anything unparseable -> null. */
function ratingOf(item: SavedItem): number | null {
  const raw = item.attrs?.Rating
  if (typeof raw !== 'string') return null
  const n = Number.parseFloat(raw.split('/')[0])
  return Number.isFinite(n) ? n : null
}

function listOf(item: SavedItem, key: string): string[] {
  const v = item.attrs?.[key]
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
}

/** Accolades we can actually evidence from Open Library subject tags. */
function accoladesOf(item: SavedItem): string[] {
  const out: string[] = []
  for (const s of listOf(item, 'Subjects')) {
    if (/new york times bestseller/i.test(s)) out.push('NYT Bestseller')
    else if (/^nyt:/i.test(s)) out.push('NYT List')
    else if (/pulitzer/i.test(s)) out.push('Pulitzer')
    else if (/booker/i.test(s)) out.push('Booker')
    else if (/nobel/i.test(s)) out.push('Nobel')
    else if (/award|prize/i.test(s) && s.length < 40) out.push(s)
  }
  return [...new Set(out)].slice(0, 3)
}

/** Drop the noisy machine tags; keep readable genre words. */
function genresOf(item: SavedItem): string[] {
  return listOf(item, 'Subjects')
    .filter((s) => !/^nyt:/i.test(s) && !/=/.test(s) && s.length < 26)
    .slice(0, 4)
}

type Sort = 'rating' | 'title' | 'recent'

export function BooksLibrary() {
  const { data, loading, error } = useFetch<{ items: SavedItem[] }>('/api/books/collection/?all=1')
  const [sort, setSort] = useState<Sort>('rating')
  const [q, setQ] = useState('')

  const items = useMemo(() => data?.items ?? [], [data])

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const filtered = needle
      ? items.filter(
          (b) =>
            b.title.toLowerCase().includes(needle) ||
            listOf(b, 'Authors').some((a) => a.toLowerCase().includes(needle)),
        )
      : items
    const copy = [...filtered]
    if (sort === 'rating') {
      copy.sort((a, b) => (ratingOf(b) ?? -1) - (ratingOf(a) ?? -1))
    } else if (sort === 'title') {
      copy.sort((a, b) => a.title.localeCompare(b.title))
    }
    return copy
  }, [items, q, sort])

  const rated = items.filter((b) => ratingOf(b) != null).length

  if (loading) return <Loading />
  if (error) return <Notice>{error}</Notice>

  return (
    <>
      <SubTabs tabs={booksTabs} />

      <header className={styles.head}>
        <h1 className={styles.h1}>My books</h1>
        <p className={styles.lede}>
          {items.length} titles collected · {rated} with an Open Library community rating
        </p>
        <div className={styles.controls}>
          <input
            className={styles.search}
            placeholder="Search title or author…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search books"
          />
          <div className={styles.sorts}>
            {(['rating', 'title', 'recent'] as Sort[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSort(s)}
                className={sort === s ? `${styles.sortBtn} ${styles.sortOn}` : styles.sortBtn}
              >
                {s === 'rating' ? 'Top rated' : s === 'title' ? 'A–Z' : 'Recent'}
              </button>
            ))}
          </div>
        </div>
      </header>

      {shown.length === 0 && <Notice>No books match “{q}”.</Notice>}

      <div className={styles.list}>
        {shown.map((b, i) => {
          const rating = ratingOf(b)
          const authors = listOf(b, 'Authors')
          const genres = genresOf(b)
          const accolades = accoladesOf(b)
          const year = typeof b.attrs?.['First published'] === 'string' ? b.attrs['First published'] : null
          return (
            <Reveal key={b.id} delay={Math.min(i * 0.015, 0.25)}>
              <Link to={savedItemLink('books', b)} className={styles.row}>
                <div className={styles.coverWrap}>
                  {b.cover_url ? (
                    <img className={styles.cover} src={b.cover_url} alt="" loading="lazy" />
                  ) : (
                    <div className={styles.noCover}>📚</div>
                  )}
                </div>

                <div className={styles.body}>
                  <h2 className={styles.title}>{b.title}</h2>

                  <div className={styles.byline}>
                    {authors.length > 0 && <span className={styles.author}>{authors.join(', ')}</span>}
                    {year && <span className={styles.year}>{year}</span>}
                  </div>

                  <div className={styles.badges}>
                    {rating != null && (
                      <span className={styles.rating} title="Open Library community rating">
                        <b>{rating.toFixed(2)}</b>
                        <span className={styles.outOf}>/5</span>
                        <span className={styles.stars} aria-hidden="true">
                          {'★'.repeat(Math.round(rating))}
                          <span className={styles.starsDim}>{'★'.repeat(5 - Math.round(rating))}</span>
                        </span>
                        <span className={styles.src}>Open Library</span>
                      </span>
                    )}
                    {accolades.map((a) => (
                      <span key={a} className={styles.accolade}>🏅 {a}</span>
                    ))}
                  </div>

                  {b.summary && <p className={styles.summary}>{b.summary}</p>}

                  {genres.length > 0 && (
                    <div className={styles.tags}>
                      {genres.map((g) => <span key={g} className={styles.tag}>{g}</span>)}
                    </div>
                  )}
                </div>
              </Link>
            </Reveal>
          )
        })}
      </div>
    </>
  )
}

export default BooksLibrary
