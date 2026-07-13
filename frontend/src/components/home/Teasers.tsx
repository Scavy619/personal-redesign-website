import { Link } from 'react-router-dom'
import { SpotlightCard } from '../../ui/SpotlightCard'
import { readRecent } from '../../lib/recent'
import { Shelf } from '../shared/Shelf'
import styles from './Teasers.module.css'

/** Recently-viewed shelf, from localStorage. */
export function RecentlyViewed() {
  const recent = readRecent()
  if (recent.length < 3) return null
  return (
    <Shelf
      title="👀 Recently viewed"
      accent="#94a3b8"
      items={recent.map((r) => ({ key: r.to, to: r.to, title: r.title, cover: r.cover }))}
    />
  )
}

/** Mystic portal + AI companion placeholder, side by side. */
export function PortalTeasers() {
  return (
    <div className={styles.pair}>
      <Link to="/mystic" className={styles.mystic}>
        <span className={styles.fog} aria-hidden />
        <span className={styles.fog2} aria-hidden />
        <span className={styles.mysticSymbols} aria-hidden>☽ ✦ ᛟ ✦ ☾</span>
        <span className={styles.mysticTitle}>🔮 Enter the Mystic</span>
        <span className={styles.mysticSub}>a hidden world of entries &amp; relics</span>
      </Link>

      <SpotlightCard className={`glass ${styles.ai}`}>
        <span className={styles.aiBadge}>coming soon</span>
        <span className={styles.aiTitle}>✨ Scavy AI</span>
        <span className={styles.aiSub}>
          Companion, recommendations and collection insights — reserved seat at the table.
        </span>
      </SpotlightCard>
    </div>
  )
}
