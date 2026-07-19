import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import Tilt from 'react-parallax-tilt'
import { prefersReducedMotion } from '../../lib/useReducedMotion'
import styles from './ItemCard.module.css'

const reduced = prefersReducedMotion()

interface Props {
  to: string
  title: string
  cover: string | null
  subtitle?: string | null
  icon?: string
  index?: number
}

export function ItemCard({ to, title, cover, subtitle, icon, index = 0 }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: Math.min(index * 0.035, 0.4) }}
    >
      <Tilt
        tiltEnable={!reduced}
        tiltMaxAngleX={7}
        tiltMaxAngleY={7}
        perspective={900}
        scale={reduced ? 1 : 1.03}
        transitionSpeed={1200}
        glareEnable={!reduced}
        glareMaxOpacity={0.16}
        glareColor="#ffffff"
        glarePosition="all"
        glareBorderRadius="14px"
        className={styles.tiltWrap}
      >
        <Link to={to} className={`glass ${styles.card}`}>
          <div className={styles.coverWrap}>
            {cover ? (
              <img src={cover} alt={title} loading="lazy" className={styles.cover} />
            ) : (
              <div className={styles.placeholder}>{icon ?? '🎞️'}</div>
            )}
            <div className={styles.glow} />
          </div>
          <div className={styles.meta}>
            <span className={styles.title}>{title}</span>
            {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
          </div>
        </Link>
      </Tilt>
    </motion.div>
  )
}
