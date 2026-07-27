import { useState } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../../api/auth'
import { updateItem } from '../../api/hooks'
import type { SavedItem } from '../../types'
import styles from './MyProgress.module.css'

const STATUSES: Record<string, string[]> = {
  games: ['Backlog', 'Playing', 'Completed', 'Dropped'],
  movies: ['Watchlist', 'Watched'],
  tv: ['Watchlist', 'Watching', 'Watched', 'Dropped'],
  'tv-anime': ['Watchlist', 'Watching', 'Watched', 'Dropped'],
  manga: ['Backlog', 'Reading', 'Finished', 'Dropped'],
  books: ['Backlog', 'Reading', 'Finished'],
}

/** Steam-style personal tracking: status, hours/progress, wishlist. Admin-only. */
export function MyProgress({ item }: { item: SavedItem }) {
  const { user } = useAuth()
  const [status, setStatus] = useState(String(item.attrs['My status'] ?? ''))
  const [hours, setHours] = useState(String(item.attrs['Hours'] ?? ''))
  const [progress, setProgress] = useState(Number(item.attrs['Progress'] ?? 0))
  const [wishlist, setWishlist] = useState(Boolean(item.attrs['Wishlist']))
  const [busy, setBusy] = useState(false)
  const statuses = STATUSES[item.category] ?? STATUSES.games
  const isGame = item.category === 'games'

  if (!user?.is_staff) return null

  async function patch(merge: Record<string, unknown>) {
    setBusy(true)
    try {
      await updateItem(item.id, { attrs_merge: merge })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={`glass ${styles.panel}`}>
      <h3 className={styles.heading}>My progress</h3>

      <div className={styles.statusRow}>
        {statuses.map((s) => (
          <motion.button
            key={s}
            whileTap={{ scale: 0.94 }}
            className={s === status ? `${styles.status} ${styles.statusOn}` : styles.status}
            disabled={busy}
            onClick={() => { const next = s === status ? '' : s; setStatus(next); patch({ 'My status': next || null }) }}
          >
            {s}
          </motion.button>
        ))}
        <motion.button
          whileTap={{ scale: 0.9 }}
          className={wishlist ? `${styles.wish} ${styles.wishOn}` : styles.wish}
          disabled={busy}
          onClick={() => { setWishlist(!wishlist); patch({ Wishlist: !wishlist || null }) }}
          title="Wishlist"
        >
          {wishlist ? '🌠 Wishlisted' : '☆ Wishlist'}
        </motion.button>
      </div>

      <div className={styles.trackRow}>
        {isGame && (
          <label className={styles.hours}>
            <span>Hours played</span>
            <input
              type="number" min={0} value={hours}
              onChange={(e) => setHours(e.target.value)}
              onBlur={() => patch({ Hours: hours ? Number(hours) : null })}
            />
          </label>
        )}
        <label className={styles.progress}>
          <span>{isGame ? 'Completion' : 'Progress'} · {progress}%</span>
          <input
            type="range" min={0} max={100} step={5} value={progress}
            onChange={(e) => setProgress(Number(e.target.value))}
            onMouseUp={() => patch({ Progress: progress || null })}
            onTouchEnd={() => patch({ Progress: progress || null })}
          />
          <span className={styles.bar}><span style={{ width: `${progress}%` }} /></span>
        </label>
      </div>
    </section>
  )
}
