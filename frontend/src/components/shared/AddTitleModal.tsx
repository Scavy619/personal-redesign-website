import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { apiGet } from '../../api/client'
import { manualAdd, quickAdd, saveItem, type QuickAddResult } from '../../api/hooks'
import { celebrate } from '../../lib/confetti'
import type { Card } from '../../types'
import styles from './AddTitleModal.module.css'

type Mode = 'search' | 'quick' | 'manual'

interface Props {
  category: string
  label: string
  placeholder?: string
  open: boolean
  onClose: () => void
  onAdded: (message: string) => void
  /** Rendered above the modes when the modal is opened globally (category picker). */
  header?: React.ReactNode
}

export function AddTitleModal({ category, label, placeholder, open, onClose, onAdded, header }: Props) {
  const [mode, setMode] = useState<Mode>('search')

  // search mode
  const [q, setQ] = useState('')
  const [results, setResults] = useState<Card[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)
  const [searching, setSearching] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // quick-add mode
  const [batch, setBatch] = useState('')
  const [quickBusy, setQuickBusy] = useState(false)
  const [quickResults, setQuickResults] = useState<QuickAddResult[] | null>(null)

  // manual mode
  const [mTitle, setMTitle] = useState('')
  const [mYear, setMYear] = useState('')
  const [mCover, setMCover] = useState('')
  const [mSummary, setMSummary] = useState('')
  const [mNotes, setMNotes] = useState('')
  const [mFetchCover, setMFetchCover] = useState(true)
  const [mBusy, setMBusy] = useState(false)

  useEffect(() => {
    if (open) {
      setMode('search')
      setQ('')
      setResults([])
      setBatch('')
      setQuickResults(null)
      setMTitle('')
      setMYear('')
      setMCover('')
      setMSummary('')
      setMNotes('')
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
    if (mode !== 'search' || query.length < 2) { setResults([]); return }
    setSearching(true)
    const t = setTimeout(() => {
      apiGet<{ cards: Card[] }>(`/api/${category}/?q=${encodeURIComponent(query)}`)
        .then((d) => setResults(d.cards.slice(0, 12)))
        .catch(() => setResults([]))
        .finally(() => setSearching(false))
    }, 350)
    return () => clearTimeout(t)
  }, [q, category, mode])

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

  async function runQuickAdd() {
    const titles = batch.split('\n').map((l) => l.trim()).filter(Boolean)
    if (titles.length === 0 || quickBusy) return
    setQuickBusy(true)
    setQuickResults(null)
    try {
      const res = await quickAdd(category, titles.slice(0, 30))
      setQuickResults(res.results)
      const added = res.results.filter((r) => r.status === 'added').length
      if (added > 0) onAdded(`${added} title${added > 1 ? 's' : ''} added to ${label}.`)
      if (added >= 3) celebrate()
    } catch {
      onAdded('Quick add failed — try again.')
    } finally {
      setQuickBusy(false)
    }
  }

  async function runManualAdd() {
    if (!mTitle.trim() || mBusy) return
    setMBusy(true)
    try {
      const res = await manualAdd(category, {
        title: mTitle.trim(),
        year: mYear.trim(),
        cover_url: mCover.trim(),
        summary: mSummary.trim(),
        notes: mNotes.trim(),
        fetch_cover: mFetchCover,
      })
      onAdded(res.message)
      onClose()
    } catch {
      onAdded('Could not add that title — try again.')
    } finally {
      setMBusy(false)
    }
  }

  function toManualPrefilled(input: string) {
    setMTitle(input.replace(/^\s*\d{1,3}[.)\-:]\s*/, '').replace(/[([]?\s*(?:19|20)\d\d\s*[)\]]?\s*$/, '').trim())
    const y = input.match(/(?:19|20)\d\d/)
    setMYear(y ? y[0] : '')
    setMode('manual')
  }

  const STATUS_UI: Record<QuickAddResult['status'], { icon: string; text: string }> = {
    added: { icon: '✅', text: 'added' },
    exists: { icon: '🟡', text: 'already in collection' },
    not_found: { icon: '❌', text: 'not found' },
    error: { icon: '⚠️', text: 'error — try again' },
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
            {header}

            <div className={styles.modes}>
              {([['search', '🔍 Search'], ['quick', '⚡ Quick add'], ['manual', '✍️ Manual']] as [Mode, string][]).map(([m, text]) => (
                <button
                  key={m}
                  className={mode === m ? `${styles.modePill} ${styles.modePillOn}` : styles.modePill}
                  onClick={() => setMode(m)}
                >
                  {text}
                </button>
              ))}
            </div>

            {mode === 'search' && (
              <>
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
                    <p className={styles.hint}>
                      Nothing found.{' '}
                      <button className={styles.linkBtn} onClick={() => { setMTitle(q.trim()); setMode('manual') }}>
                        Add “{q.trim()}” manually →
                      </button>
                    </p>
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
              </>
            )}

            {mode === 'quick' && (
              <>
                <p className={styles.help}>
                  Paste titles — one per line, year optional. e.g. <code>Inception 2010</code>
                </p>
                <textarea
                  className={styles.textarea}
                  rows={6}
                  value={batch}
                  placeholder={'The Prestige (2006)\nDune\nBlade Runner 2049'}
                  onChange={(e) => setBatch(e.target.value)}
                />
                <button className="btn-accent" onClick={runQuickAdd} disabled={quickBusy || !batch.trim()}>
                  {quickBusy ? 'Adding — fetching details…' : '⚡ Add all'}
                </button>
                {quickResults && (
                  <div className={styles.results}>
                    {quickResults.map((r, i) => (
                      <motion.div
                        key={`${r.input}-${i}`}
                        className={styles.quickRow}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                      >
                        {r.item?.cover_url
                          ? <img src={r.item.cover_url} alt="" />
                          : <span className={styles.rowPh}>{STATUS_UI[r.status].icon}</span>}
                        <span className={styles.quickBody}>
                          <span className={styles.rowTitle}>{r.matched_title ?? r.input}</span>
                          <span className={styles.rowSub}>
                            {STATUS_UI[r.status].icon} {STATUS_UI[r.status].text}
                            {r.matched_title && r.matched_title !== r.input ? ` · from “${r.input}”` : ''}
                          </span>
                        </span>
                        {r.status === 'not_found' && (
                          <button className={styles.linkBtn} onClick={() => toManualPrefilled(r.input)}>
                            Add manually →
                          </button>
                        )}
                      </motion.div>
                    ))}
                  </div>
                )}
              </>
            )}

            {mode === 'manual' && (
              <div className={styles.manualForm}>
                <label className={styles.field}>
                  <span>Title *</span>
                  <input value={mTitle} onChange={(e) => setMTitle(e.target.value)} maxLength={300} />
                </label>
                <div className={styles.fieldRow}>
                  <label className={styles.field}>
                    <span>Year</span>
                    <input value={mYear} onChange={(e) => setMYear(e.target.value)} placeholder="2024" maxLength={10} />
                  </label>
                  <label className={`${styles.field} ${styles.grow}`}>
                    <span>Cover image URL (optional)</span>
                    <input value={mCover} onChange={(e) => setMCover(e.target.value)} placeholder="https://…" />
                  </label>
                </div>
                <label className={styles.field}>
                  <span>Summary (optional)</span>
                  <textarea rows={3} value={mSummary} onChange={(e) => setMSummary(e.target.value)} />
                </label>
                <label className={styles.field}>
                  <span>Notes (optional)</span>
                  <input value={mNotes} onChange={(e) => setMNotes(e.target.value)} maxLength={300} />
                </label>
                {!mCover.trim() && (
                  <label className={styles.check}>
                    <input type="checkbox" checked={mFetchCover} onChange={(e) => setMFetchCover(e.target.checked)} />
                    Try to fetch cover art automatically
                  </label>
                )}
                <button className="btn-accent" onClick={runManualAdd} disabled={mBusy || !mTitle.trim()}>
                  {mBusy ? 'Adding…' : '✍️ Add title'}
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
