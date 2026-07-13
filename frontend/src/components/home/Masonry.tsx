import { Link } from 'react-router-dom'
import { savedItemLink } from '../../nav'
import type { SavedItem } from '../../types'
import styles from './Masonry.module.css'

/** CSS-columns masonry wall (mixed heights) for anime + manga. */
export function Masonry({ groups }: { groups: { category: string; items: SavedItem[]; chip: string; accent: string }[] }) {
  const cards = groups.flatMap((g) =>
    g.items.map((it) => ({ ...it, _cat: g.category, _chip: g.chip, _accent: g.accent })),
  )
  if (cards.length === 0) return null

  return (
    <div className={styles.wall}>
      {cards.map((it, i) => (
        <Link
          key={`${it._cat}-${it.id}`}
          to={savedItemLink(it._cat, it)}
          className={`glass ${styles.tile}`}
          style={{ '--accent': it._accent, '--h': `${210 + ((i * 53) % 120)}px` } as React.CSSProperties}
        >
          {it.cover_url ? <img src={it.cover_url} alt={it.title} loading="lazy" /> : <span className={styles.ph}>⛩️</span>}
          <span className={styles.scrim} />
          <span className={`chip chip--accent ${styles.chip}`}>{it._chip}</span>
          <span className={styles.title}>
            {it.title}
            {it.rating != null && <em> ★ {it.rating}</em>}
          </span>
        </Link>
      ))}
    </div>
  )
}
