import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { savedItemLink } from '../../nav'
import type { SavedItem } from '../../types'
import styles from './Carousel.module.css'

/** Center-focused carousel: middle card large, neighbours recede. */
export function Carousel({ category, items, accent }: { category: string; items: SavedItem[]; accent: string }) {
  const [center, setCenter] = useState(Math.min(1, Math.max(items.length - 1, 0)))
  if (items.length === 0) return null

  return (
    <div className={styles.wrap} style={{ '--accent': accent } as React.CSSProperties}>
      <div className={styles.stage}>
        {items.map((it, i) => {
          const off = i - center
          if (Math.abs(off) > 2) return null
          return (
            <motion.div
              key={it.id}
              className={styles.slide}
              animate={{
                x: `${off * 62}%`,
                scale: off === 0 ? 1 : Math.abs(off) === 1 ? 0.78 : 0.6,
                opacity: off === 0 ? 1 : Math.abs(off) === 1 ? 0.55 : 0.22,
                zIndex: 10 - Math.abs(off),
                rotateY: off * -8,
              }}
              transition={{ type: 'spring', stiffness: 240, damping: 28 }}
              onClick={() => off !== 0 && setCenter(i)}
              style={{ cursor: off === 0 ? 'default' : 'pointer' }}
            >
              {off === 0 ? (
                <Link to={savedItemLink(category, it)} className={styles.card}>
                  {it.cover_url ? <img src={it.cover_url} alt={it.title} /> : <span className={styles.ph}>📺</span>}
                  <span className={styles.caption}>
                    {it.title}
                    {it.rating != null && <em> ★ {it.rating}</em>}
                  </span>
                </Link>
              ) : (
                <div className={styles.card}>
                  {it.cover_url ? <img src={it.cover_url} alt="" /> : <span className={styles.ph}>📺</span>}
                </div>
              )}
            </motion.div>
          )
        })}
      </div>
      <div className={styles.controls}>
        <button aria-label="Previous" onClick={() => setCenter((c) => Math.max(c - 1, 0))}>‹</button>
        <span className={styles.count}>{center + 1} / {items.length}</span>
        <button aria-label="Next" onClick={() => setCenter((c) => Math.min(c + 1, items.length - 1))}>›</button>
      </div>
    </div>
  )
}
