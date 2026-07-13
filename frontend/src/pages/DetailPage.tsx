import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useCategoryConfig, useItemDetail } from '../api/hooks'
import { Loading, Notice } from '../components/shared/Notice'
import { MyProgress } from '../components/shared/MyProgress'
import { RelatedRow } from '../components/shared/RelatedRow'
import { SaveButton } from '../components/shared/SaveButton'
import { Toast } from '../components/shared/Toast'
import { Verdict } from '../components/shared/Verdict'
import { pushRecent } from '../lib/recent'
import styles from './DetailPage.module.css'

function attrText(v: unknown): string {
  if (Array.isArray(v)) return v.map(String).join(', ')
  return String(v)
}

interface Props {
  category: string
  basePath?: string
}

export function DetailPage({ category, basePath }: Props) {
  const base = basePath ?? `/${category}`
  const { extId = '' } = useParams()
  const cfg = useCategoryConfig(category)
  const { data: d, loading, error } = useItemDetail(category, extId)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (d) {
      pushRecent({ to: `${base}/${extId}`, title: d.title, cover: d.cover, category })
    }
  }, [d, base, extId, category])

  if (loading || !cfg) return <Loading />
  if (error || !d) return <Notice>Could not load this title — it may no longer exist upstream.</Notice>

  const attrs = Object.entries(d.attrs).filter(
    ([, v]) => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0),
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {d.backdrop && (
        <div className={styles.backdrop}>
          <img src={d.backdrop} alt="" />
        </div>
      )}

      <nav className={styles.crumbs}>
        <Link to={base}>{cfg.icon} {cfg.label}</Link>
        <span> / </span>
        <span className={styles.crumbHere}>{d.title}</span>
      </nav>

      <div className={styles.hero}>
        {d.cover && (
          <motion.img
            src={d.cover}
            alt={d.title}
            className={`glass ${styles.cover}`}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35 }}
          />
        )}
        <div className={styles.heroBody}>
          <h1 className={styles.title}>{d.title}</h1>
          {d.summary && <p className={styles.summary}>{d.summary}</p>}
          <div className={styles.actions}>
            <SaveButton
              category={category}
              extId={extId}
              initialSaved={d.is_saved}
              label={cfg.label}
              onSaved={setToast}
            />
            <a href={d.source_url} target="_blank" rel="noreferrer" className={styles.sourceLink}>
              View on {d.source_name} ↗
            </a>
          </div>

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

      {typeof d.attrs.Cast === 'string' && (
        <div className={styles.castRow}>
          {String(d.attrs.Cast).split(',').slice(0, 8).map((name) => (
            <span key={name} className="chip">🎭 {name.trim()}</span>
          ))}
        </div>
      )}

      {d.saved_item && <MyProgress item={d.saved_item} />}
      {d.saved_item && <Verdict item={d.saved_item} />}

      {d.videos.length > 0 && (
        <>
          <h2 className="section-title">Trailers &amp; videos</h2>
          <div className={styles.videos}>
            {d.videos.map((v, i) =>
              v.mp4 ? (
                <video key={i} controls preload="none" poster={v.thumb ?? undefined} className={`glass ${styles.video}`}>
                  <source src={v.mp4} type="video/mp4" />
                </video>
              ) : v.youtube_id ? (
                <iframe
                  key={i}
                  className={`glass ${styles.video}`}
                  src={`https://www.youtube.com/embed/${v.youtube_id}`}
                  title={v.title}
                  allowFullScreen
                />
              ) : null,
            )}
          </div>
        </>
      )}

      {d.images.length > 0 && (
        <>
          <h2 className="section-title">Gallery</h2>
          <div className={styles.gallery}>
            {d.images.map((src, i) => (
              <a key={i} href={src} target="_blank" rel="noreferrer">
                <img src={src} alt="" loading="lazy" className={`glass ${styles.shot}`} />
              </a>
            ))}
          </div>
        </>
      )}

      <RelatedRow
        category={category}
        excludeId={d.saved_item?.id}
        genres={Array.isArray(d.attrs.Genres) ? d.attrs.Genres.map(String)
          : d.attrs.Genres ? String(d.attrs.Genres).split(',').map((s) => s.trim())
          : d.attrs.Genre ? [String(d.attrs.Genre)] : []}
        accent={cfg.accent}
      />

      <Toast message={toast} onDismiss={() => setToast(null)} />
    </motion.div>
  )
}
