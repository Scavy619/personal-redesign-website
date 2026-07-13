import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { GameAnalytics } from '../../types'
import styles from './GameModal.module.css'

const ytSearch = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`

export function GameModal({ game, onClose }: { game: GameAnalytics | null; onClose: () => void }) {
  useEffect(() => {
    if (!game) return
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKey)
    }
  }, [game, onClose])

  return (
    <AnimatePresence>
      {game && (
        <motion.div
          className={styles.backdrop}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.22 }}
          >
            <button className={styles.close} onClick={onClose} aria-label="Close">✕</button>

            <div className={styles.hero}>
              {game.cover ? (
                <img className={styles.art} src={game.cover} alt={`${game.title} cover art`} />
              ) : (
                <div className={`${styles.art} ${styles.artPh}`} aria-hidden>🎮</div>
              )}
              <div>
                <h2>{game.title}</h2>
                <div className={styles.chips}>
                  {game.platform && <span className={`${styles.chip} ${styles.chipAcc}`}>{game.platform}</span>}
                  {game.year && <span className={styles.chip}>📅 {game.year}</span>}
                  {game.genres.map((x) => <span key={x} className={styles.chip}>{x}</span>)}
                  {game.esrb && <span className={styles.chip}>ESRB {game.esrb}</span>}
                </div>
              </div>
            </div>

            <div className={styles.body}>
              <div className={styles.scoreRow}>
                <div className={styles.scoreCard}>
                  <div className={styles.k}>Metacritic</div>
                  <div
                    className={styles.v}
                    style={{
                      color: game.metacritic == null ? 'var(--text-dim)'
                        : game.metacritic >= 80 ? '#4ade80'
                        : game.metacritic >= 60 ? '#facc15' : '#f87171',
                    }}
                  >
                    {game.metacritic ?? '—'}
                  </div>
                  <div className={styles.s}>{game.metacritic == null ? 'not rated' : 'critic score'}</div>
                </div>
                <div className={styles.scoreCard}>
                  <div className={styles.k}>Steam rating</div>
                  <div className={styles.v}>{game.steam != null ? `${game.steam}%` : '—'}</div>
                  <div className={styles.s}>{game.steamLabel || (game.steam == null ? 'no review data' : 'user reviews')}</div>
                </div>
              </div>

              <dl className={styles.meta}>
                {game.dev && <div><dt>Developer</dt><dd>{game.dev}</dd></div>}
                {game.pub && <div><dt>Publisher</dt><dd>{game.pub}</dd></div>}
                {game.launcher && <div><dt>Launcher / source</dt><dd>{game.launcher}</dd></div>}
                {game.year && <div><dt>Release year</dt><dd>{game.year}</dd></div>}
              </dl>

              {game.summary
                ? <p className={styles.desc}>{game.summary}</p>
                : <p className={`${styles.desc} ${styles.descDim}`}>No description saved for this game yet.</p>}

              <h4>Video reviews</h4>
              <iframe
                className={styles.video}
                title={`YouTube reviews for ${game.title}`}
                src={`https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(`${game.title} game review`)}`}
                allow="accelerometer; encrypted-media; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />

              <h4>More media &amp; reviews</h4>
              <div className={styles.linkRow}>
                <a className={styles.extBtn} target="_blank" rel="noreferrer" href={ytSearch(`${game.title} review`)}>▶️ Reviews on YouTube</a>
                <a className={styles.extBtn} target="_blank" rel="noreferrer" href={ytSearch(`${game.title} official trailer`)}>🎬 Trailers</a>
                <a className={styles.extBtn} target="_blank" rel="noreferrer" href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`${game.title} game screenshots`)}`}>🖼️ Screenshots</a>
                <a className={styles.extBtn} target="_blank" rel="noreferrer" href={`https://www.metacritic.com/search/${encodeURIComponent(game.title)}/`}>Ⓜ️ Metacritic</a>
                <a className={styles.extBtn} target="_blank" rel="noreferrer" href={`https://rawg.io/search?query=${encodeURIComponent(game.title)}`}>🕹️ RAWG</a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
