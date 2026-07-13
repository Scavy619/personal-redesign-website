import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { NAV } from '../nav'
import styles from './Info.module.css'

const LOVES = [
  { icon: '🎮', title: 'Gaming', text: 'A library of 750+ titles across PS4, PS5 and PC — action-adventure above all.' },
  { icon: '🎬', title: 'Movies & TV', text: 'From blockbusters to slow-burn series. Always chasing the next great story.' },
  { icon: '⛩️', title: 'Anime & Manga', text: 'Seasonal anime and long-running manga — both piles keep growing.' },
  { icon: '⚽', title: 'Football & Cricket', text: 'Match days are sacred. Analysis, highlights and the occasional hot take.' },
  { icon: '📚', title: 'Books', text: 'Reading notes and recommendations, one book at a time.' },
  { icon: '🔮', title: 'Writing', text: 'Mystic journal entries and blog posts — thoughts, links and experiments.' },
]

export function Info() {
  return (
    <div className={styles.wrap}>
      <motion.section
        className={styles.hero}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className={styles.avatar}>🐾</div>
        <h1 className={styles.title}>Hey, I'm <span className="accent-text">Scavy</span></h1>
        <p className={styles.lead}>
          This is my personal library — everything I play, watch, read and follow,
          collected in one place. Built for fun, kept for memory.
        </p>
        <div className={styles.contact}>
          <a className="btn-accent" href="mailto:bittu.parashar619@gmail.com">
            ✉️ bittu.parashar619@gmail.com
          </a>
        </div>
      </motion.section>

      <h2 className="section-title">What I love</h2>
      <div className={styles.grid}>
        {LOVES.map((l, i) => (
          <motion.div
            key={l.title}
            className={`glass ${styles.card}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 + i * 0.05 }}
          >
            <span className={styles.cardIcon}>{l.icon}</span>
            <h3>{l.title}</h3>
            <p>{l.text}</p>
          </motion.div>
        ))}
      </div>

      <h2 className="section-title">Explore the library</h2>
      <div className={styles.quickLinks}>
        {NAV.filter((g) => g.label !== 'Info').map((g) => (
          <Link
            key={g.label}
            to={g.path}
            className={`glass ${styles.quickLink}`}
            style={{ '--tile-accent': g.accent } as React.CSSProperties}
          >
            {g.icon} {g.label}
          </Link>
        ))}
      </div>
    </div>
  )
}
