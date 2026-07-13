import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useCategoryConfig, useSavedItem } from '../api/hooks'
import { Loading, Notice } from '../components/shared/Notice'
import { Verdict } from '../components/shared/Verdict'
import styles from './DetailPage.module.css'

function attrText(v: unknown): string {
  if (Array.isArray(v)) return v.map(String).join(', ')
  return String(v)
}

interface Props {
  category: string
  basePath: string
}

export function SavedDetailPage({ category, basePath }: Props) {
  const { itemId = '' } = useParams()
  const cfg = useCategoryConfig(category)
  const { data, loading, error } = useSavedItem(category, itemId)

  if (loading || !cfg) return <Loading />
  if (error || !data) return <Notice>This title is not in the collection.</Notice>
  const item = data.item

  const attrs = Object.entries(item.attrs).filter(
    ([, v]) => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0),
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {item.cover_url && (
        <div className={styles.backdrop}>
          <img src={item.cover_url} alt="" />
        </div>
      )}

      <nav className={styles.crumbs}>
        <Link to={basePath}>{cfg.icon} {cfg.label}</Link>
        <span> / </span>
        <span className={styles.crumbHere}>{item.title}</span>
      </nav>

      <div className={styles.hero}>
        {item.cover_url ? (
          <motion.img
            src={item.cover_url}
            alt={item.title}
            className={`glass ${styles.cover}`}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35 }}
          />
        ) : (
          <div className={`glass ${styles.coverPh}`}>{cfg.icon}</div>
        )}
        <div className={styles.heroBody}>
          <h1 className={styles.title}>{item.title}</h1>
          {item.summary && <p className={styles.summary}>{item.summary}</p>}

          {attrs.length > 0 && (
            <dl className={`glass ${styles.attrs}`}>
              {attrs.map(([k, v]) => (
                <div key={k} className={styles.attrRow}>
                  <dt>{k}</dt>
                  <dd>{attrText(v)}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      <Verdict item={item} />
    </motion.div>
  )
}
