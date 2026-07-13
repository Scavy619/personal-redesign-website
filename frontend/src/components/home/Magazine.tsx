import { Link } from 'react-router-dom'
import { SpotlightCard } from '../../ui/SpotlightCard'
import { savedItemLink } from '../../nav'
import type { SavedItem } from '../../types'
import styles from './Magazine.module.css'

/** Magazine layout: one hero feature (top-rated) + a stack of minis. */
export function Magazine({ category, items, accent }: { category: string; items: SavedItem[]; accent: string }) {
  if (items.length === 0) return null
  const sorted = [...items].sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1))
  const feature = sorted[0]
  const minis = sorted.slice(1, 5)
  const quote = feature.review?.split('\n').find((l) => l.trim())?.replace(/[*_#>]/g, '').trim()

  return (
    <div className={styles.mag} style={{ '--accent': accent } as React.CSSProperties}>
      <SpotlightCard className={`glass ${styles.feature}`}>
        <Link to={savedItemLink(category, feature)} className={styles.featureLink}>
          {feature.cover_url && <img src={feature.cover_url} alt="" className={styles.featureArt} />}
          <div className={styles.featureScrim} />
          <div className={styles.featureBody}>
            <span className="chip chip--accent">Featured verdict</span>
            <h3 className={styles.featureTitle}>{feature.title}</h3>
            {feature.rating != null && (
              <div className={styles.featureScore}>
                <span className="score-ring" style={{ '--pct': feature.rating * 10, width: 56, height: 56, fontSize: '1.2rem' } as React.CSSProperties}>
                  {feature.rating}
                </span>
                {quote && <p className={styles.quote}>“{quote.length > 130 ? quote.slice(0, 130) + '…' : quote}”</p>}
              </div>
            )}
          </div>
        </Link>
      </SpotlightCard>

      <div className={styles.stack}>
        {minis.map((it) => (
          <Link key={it.id} to={savedItemLink(category, it)} className={`glass ${styles.mini}`}>
            {it.cover_url ? <img src={it.cover_url} alt="" /> : <span className={styles.miniPh}>🎬</span>}
            <span className={styles.miniTitle}>{it.title}</span>
            {it.rating != null && <span className={styles.miniRating}>★ {it.rating}</span>}
          </Link>
        ))}
      </div>
    </div>
  )
}
