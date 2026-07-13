import { useRef } from 'react'
import { Link } from 'react-router-dom'
import styles from './Shelf.module.css'

export interface ShelfItem {
  key: string | number
  to: string
  title: string
  cover: string | null
  subtitle?: string | null
  rating?: number | null
}

interface Props {
  title: string
  accent?: string
  items: ShelfItem[]
  icon?: string
  seeAll?: string
}

export function Shelf({ title, accent, items, icon, seeAll }: Props) {
  const track = useRef<HTMLDivElement>(null)

  if (items.length === 0) return null

  function nudge(dir: 1 | -1) {
    track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.8, behavior: 'smooth' })
  }

  return (
    <section className={styles.shelf} style={accent ? ({ '--accent': accent } as React.CSSProperties) : undefined}>
      <div className={styles.head}>
        <h2 className={styles.title}>{title}</h2>
        {seeAll && <Link to={seeAll} className={styles.seeAll}>See all →</Link>}
        <div className={styles.chevrons}>
          <button aria-label="Scroll left" onClick={() => nudge(-1)}>‹</button>
          <button aria-label="Scroll right" onClick={() => nudge(1)}>›</button>
        </div>
      </div>
      <div className={styles.trackWrap}>
        <div className={styles.track} ref={track}>
          {items.map((it) => (
            <Link key={it.key} to={it.to} className={styles.poster}>
              {it.cover ? (
                <img src={it.cover} alt={it.title} loading="lazy" />
              ) : (
                <span className={styles.ph}>{icon ?? '🎞️'}</span>
              )}
              {it.rating != null && <span className={styles.badge}>★ {it.rating}</span>}
              <span className={styles.label}>
                <span className={styles.labelTitle}>{it.title}</span>
                {it.subtitle && <span className={styles.labelSub}>{it.subtitle}</span>}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
