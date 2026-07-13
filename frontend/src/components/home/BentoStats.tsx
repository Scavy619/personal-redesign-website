import { Link } from 'react-router-dom'
import { StatCounter } from '../../ui/StatCounter'
import { SpotlightCard } from '../../ui/SpotlightCard'
import { SECTIONS } from '../../nav'
import styles from './BentoStats.module.css'

interface Stats {
  counts: Record<string, number>
  posts: number
  rated: number
  reviews: number
  growth: { month: string; n: number }[]
}

export function BentoStats({ stats }: { stats: Stats }) {
  const games = stats.counts.games ?? 0
  const screen = (stats.counts.movies ?? 0) + (stats.counts.tv ?? 0)
  const pages = (stats.counts['tv-anime'] ?? 0) + (stats.counts.manga ?? 0) + (stats.counts.books ?? 0)
  const maxMonth = Math.max(...stats.growth.map((g) => g.n), 1)

  return (
    <div className={styles.bento}>
      <SpotlightCard className={`glass ${styles.big}`} style={{ '--accent': SECTIONS.games.accent } as React.CSSProperties}>
        <Link to="/games/titles" className={styles.fill}>
          <span className={styles.icon}>🎮</span>
          <span className={styles.n}><StatCounter value={games} /></span>
          <span className={styles.label}>games in the vault</span>
        </Link>
      </SpotlightCard>

      <SpotlightCard className={`glass ${styles.cell}`} style={{ '--accent': SECTIONS.movies.accent } as React.CSSProperties}>
        <Link to="/movies" className={styles.fill}>
          <span className={styles.icon}>🎬</span>
          <span className={styles.n}><StatCounter value={screen} /></span>
          <span className={styles.label}>movies &amp; shows watched</span>
        </Link>
      </SpotlightCard>

      <SpotlightCard className={`glass ${styles.cell}`} style={{ '--accent': SECTIONS['tv-anime'].accent } as React.CSSProperties}>
        <Link to="/anime" className={styles.fill}>
          <span className={styles.icon}>⛩️</span>
          <span className={styles.n}><StatCounter value={pages} /></span>
          <span className={styles.label}>anime, manga &amp; books</span>
        </Link>
      </SpotlightCard>

      <SpotlightCard className={`glass ${styles.cell}`} style={{ '--accent': '#eab308' } as React.CSSProperties}>
        <Link to="/profile" className={styles.fill}>
          <span className={styles.icon}>⭐</span>
          <span className={styles.n}><StatCounter value={stats.rated} /></span>
          <span className={styles.label}>verdicts delivered</span>
        </Link>
      </SpotlightCard>

      <SpotlightCard className={`glass ${styles.wide}`}>
        <div className={styles.sparkWrap}>
          <span className={styles.label}>collection growth</span>
          <div className={styles.spark}>
            {stats.growth.slice(-14).map((g) => (
              <div
                key={g.month}
                className={styles.bar}
                style={{ height: `${Math.max((g.n / maxMonth) * 100, 6)}%` }}
                title={`${g.month}: ${g.n}`}
              />
            ))}
          </div>
        </div>
      </SpotlightCard>
    </div>
  )
}
