import { Link } from 'react-router-dom'
import { savedItemLink, SECTIONS } from '../../nav'
import type { SavedItem } from '../../types'
import styles from './VerdictTimeline.module.css'

/** Vertical timeline of the latest rated titles with score rings. */
export function VerdictTimeline({ items }: { items: SavedItem[] }) {
  const rated = items
    .filter((i) => i.rating != null)
    .sort((a, b) => (b.created_at > a.created_at ? 1 : -1))
    .slice(0, 6)
  if (rated.length === 0) return null

  return (
    <div className={styles.timeline}>
      {rated.map((it) => {
        const sec = SECTIONS[it.category]
        return (
          <Link
            key={it.id}
            to={savedItemLink(it.category, it)}
            className={styles.row}
            style={{ '--accent': sec?.accent ?? 'var(--accent)' } as React.CSSProperties}
          >
            <span className={styles.node} />
            <span
              className="score-ring"
              style={{ '--pct': (it.rating ?? 0) * 10, width: 46, height: 46, fontSize: '1rem' } as React.CSSProperties}
            >
              {it.rating}
            </span>
            <span className={styles.body}>
              <span className={styles.title}>{it.title}</span>
              <span className={styles.meta}>{sec?.icon} {sec?.label}</span>
            </span>
            {it.review && <span className={styles.hasReview}>✍️ reviewed</span>}
          </Link>
        )
      })}
    </div>
  )
}
