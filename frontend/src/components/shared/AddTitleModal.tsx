import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { apiGet } from '../../api/client'
import { saveItem } from '../../api/hooks'
import type { Card } from '../../types'
import styles from './AddTitleModal.module.css'

interface Props {
  category: string
  label: string
  placeholder?: string
  open: boolean
  onClose: () => void
  onAdded: (message: string) => void
}

export function AddTitleModal({ category, label, placeholder, open, onClose, onAdded }: Props) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<Card[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)
  const [searching, setSearching] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setQ('')
      setResults([])
      setTimeout(() => inputRef.current?.focus(), 60)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    const query = q.trim()
    if (query.length < 2) { setResults([]); return }
    setSearching(true)
    const t = setTimeout(() => {
      apiGet<{ cards: Card[] }>(`/api/${category}/?q=${encodeURIComponent(query)}`)
        .then((d) => setResults(d.cards.slice(0, 12)))
        .catch(() => setResults([]))
        .finally(() => setSearching(false))
    }, 350)
    return () => clearTimeout(t)
  }, [q, category])

  async function add(card: Card) {
    if (busyId) return
    setBusyId(card.id)
    try {
      const res = await saveItem(category, card.id)
      onAdded(res.message)
      onClose()
    } catch {
      onAdded('Could not add that title — try again.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={styles.backdrop}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            className={styles.modal}
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.22 }}
          >
            <h2 className={styles.title}>Add to {label}</h2>
            <input
              ref={inputRef}
              className={styles.input}
              type="search"
              value={q}
              placeholder={placeholder ?? 'Search…'}
              onChange={(e) => setQ(e.target.value)}
            />
            <div className={styles.results}>
              {searching && <p className={styles.hint}>Searching…</p>}
              {!searching && q.trim().length >= 2 && results.length === 0 && (
                <p className={styles.hint}>Nothing found.</p>
              )}
              {results.map((c) => (
                <button key={c.id} className={styles.row} onClick={() => add(c)} disabled={busyId !== null}>
                  {c.cover ? <img src={c.cover} alt="" /> : <span className={styles.rowPh}>🎞️</span>}
                  <span className={styles.rowTitle}>{c.title}</span>
                  {c.subtitle && <span className={styles.rowSub}>{c.subtitle}</span>}
                  <span className={styles.rowAdd}>{busyId === c.id ? '…' : '＋'}</span>
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
