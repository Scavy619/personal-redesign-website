import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import styles from './Billboard.module.css'

export interface BillboardSlide {
  key: string | number
  to: string
  title: string
  image: string
  sectionLabel: string
  accent: string
  subtitle?: string | null
}

const HOLD_MS = 6000

export function Billboard({ slides }: { slides: BillboardSlide[] }) {
  const pool = useMemo(() => slides.filter((s) => s.image), [slides])
  const [i, setI] = useState(0)

  useEffect(() => {
    if (pool.length < 2) return
    const t = setInterval(() => setI((n) => (n + 1) % pool.length), HOLD_MS)
    return () => clearInterval(t)
  }, [pool.length])

  const slide = pool[i % Math.max(pool.length, 1)]

  return (
    <div className={styles.billboard}>
      <AnimatePresence mode="popLayout">
        {slide && (
          <motion.img
            key={slide.key}
            src={slide.image}
            alt=""
            className={styles.backdrop}
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1.12 }}
            exit={{ opacity: 0 }}
            transition={{ opacity: { duration: 1.1 }, scale: { duration: HOLD_MS / 1000 + 1.5, ease: 'linear' } }}
          />
        )}
      </AnimatePresence>
      <div className={styles.scrim} />

      <div className={styles.content}>
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <p className={styles.kicker}>MY CASTLE OF HOBBIES</p>
          <h1 className={styles.name}>
            Home of <span className={styles.accent}>Scavy</span>
          </h1>
          <p className={styles.tagline}>
            Everything I play, watch and read — with my own verdicts.
          </p>
        </motion.div>

        {slide && (
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.key}
              className={styles.nowShowing}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
            >
              <span className={styles.chip} style={{ '--accent': slide.accent } as React.CSSProperties}>
                {slide.sectionLabel}
              </span>
              <Link to={slide.to} className={styles.slideTitle}>{slide.title}</Link>
              {slide.subtitle && <span className={styles.slideSub}>{slide.subtitle}</span>}
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {pool.length > 1 && (
        <div className={styles.dots}>
          {pool.map((s, n) => (
            <button
              key={s.key}
              aria-label={`Slide ${n + 1}`}
              className={n === i ? styles.dotActive : styles.dot}
              onClick={() => setI(n)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
