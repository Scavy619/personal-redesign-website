import { Link } from 'react-router-dom'
import { savedItemLink } from '../../nav'
import type { SavedItem } from '../../types'
import styles from './Bookshelf.module.css'

const SPINE_TONES = ['#4a3222', '#5b3a4a', '#2f4a3a', '#3a3a5b', '#5b4a2a', '#43304f', '#2f4550']

/** Cozy shelf: books as spines standing on a wooden shelf line. */
export function Bookshelf({ items }: { items: SavedItem[] }) {
  if (items.length === 0) return null

  return (
    <div className={styles.shelfWrap}>
      <div className={styles.row}>
        {items.map((it, i) => (
          <Link
            key={it.id}
            to={savedItemLink('books', it)}
            className={styles.spine}
            style={{
              '--tone': SPINE_TONES[i % SPINE_TONES.length],
              '--lean': `${(i * 7) % 3 === 0 ? -1.5 : 0}deg`,
            } as React.CSSProperties}
            title={it.title}
          >
            <span className={styles.spineTitle}>{it.title}</span>
            {it.rating != null && <span className={styles.spineStar}>★{it.rating}</span>}
          </Link>
        ))}
        {items.filter((it) => it.cover_url).slice(0, 2).map((it) => (
          <Link key={`c-${it.id}`} to={savedItemLink('books', it)} className={styles.facing}>
            <img src={it.cover_url} alt={it.title} loading="lazy" />
          </Link>
        ))}
      </div>
      <div className={styles.plank} />
    </div>
  )
}
