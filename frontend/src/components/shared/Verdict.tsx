import { useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { motion } from 'framer-motion'
import { useAuth } from '../../api/auth'
import { updateItem } from '../../api/hooks'
import { celebrate } from '../../lib/confetti'
import type { SavedItem } from '../../types'
import styles from './Verdict.module.css'

const LABELS: Record<number, string> = {
  1: 'Unbearable', 2: 'Painful', 3: 'Bad', 4: 'Mediocre', 5: 'Okay',
  6: 'Decent', 7: 'Good', 8: 'Great', 9: 'Amazing', 10: 'Masterpiece',
}

export function Verdict({ item }: { item: SavedItem }) {
  const { user } = useAuth()
  const [rating, setRating] = useState<number | null>(item.rating)
  const [review, setReview] = useState(item.review)
  const [editing, setEditing] = useState(false)
  const [draftRating, setDraftRating] = useState<number>(item.rating ?? 8)
  const [draftReview, setDraftReview] = useState(item.review)
  const [busy, setBusy] = useState(false)

  async function save() {
    if (busy) return
    setBusy(true)
    try {
      const res = await updateItem(item.id, { rating: draftRating, review: draftReview })
      setRating(res.item.rating)
      setReview(res.item.review)
      setEditing(false)
      if ((res.item.rating ?? 0) >= 9) celebrate()
    } finally {
      setBusy(false)
    }
  }

  return (
    <motion.section
      className={`glass ${styles.verdict}`}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className={styles.head}>
        <h2 className={styles.heading}>Scavy's Verdict</h2>
        {user?.is_staff && (
          <button className={styles.editBtn} onClick={() => setEditing((e) => !e)}>
            {editing ? 'Cancel' : rating != null || review ? '✏️ Edit' : '✏️ Write review'}
          </button>
        )}
      </div>

      {!editing && (
        <div className={styles.body}>
          {rating != null ? (
            <div className={styles.scoreCol}>
              <div className="score-ring" style={{ '--pct': rating * 10 } as React.CSSProperties}>
                {rating}
              </div>
              <span className={styles.scoreLabel}>{LABELS[rating]}</span>
            </div>
          ) : (
            <div className={styles.scoreCol}>
              <div className={`score-ring ${styles.ringEmpty}`}>–</div>
              <span className={styles.scoreLabel}>Not rated yet</span>
            </div>
          )}
          <div className={styles.reviewText}>
            {review ? (
              <Markdown remarkPlugins={[remarkGfm]}>{review}</Markdown>
            ) : (
              <p className={styles.noReview}>No review written yet — this one's still waiting for my verdict.</p>
            )}
          </div>
        </div>
      )}

      {editing && (
        <div className={styles.editor}>
          <div className={styles.sliderRow}>
            <input
              type="range"
              min={1}
              max={10}
              value={draftRating}
              onChange={(e) => setDraftRating(Number(e.target.value))}
            />
            <div className="score-ring" style={{ '--pct': draftRating * 10 } as React.CSSProperties}>
              {draftRating}
            </div>
          </div>
          <p className={styles.sliderLabel}>{LABELS[draftRating]}</p>
          <textarea
            rows={7}
            value={draftReview}
            placeholder="My thoughts… (markdown supported)"
            onChange={(e) => setDraftReview(e.target.value)}
          />
          <button className="btn-accent" onClick={save} disabled={busy}>
            {busy ? 'Saving…' : 'Save verdict'}
          </button>
        </div>
      )}
    </motion.section>
  )
}
