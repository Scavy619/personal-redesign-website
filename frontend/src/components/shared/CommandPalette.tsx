import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { apiGet } from '../../api/client'
import { SECTIONS, savedItemLink } from '../../nav'
import type { SavedItem } from '../../types'
import styles from './CommandPalette.module.css'

interface Hit {
  key: string
  to: string
  title: string
  cover: string | null
  section: string
  accent: string
  icon: string
  rating: number | null
}

const CATEGORIES = Object.keys(SECTIONS)

export function CommandPalette() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const [index, setIndex] = useState<Hit[] | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Global shortcut: Ctrl/Cmd+K toggles.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((o) => !o)
      } else if (e.key === 'Escape') {
        setOpen(false)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // Lazily build the search index (all collections) on first open.
  useEffect(() => {
    if (!open) return
    setQ('')
    setSel(0)
    setTimeout(() => inputRef.current?.focus(), 60)
    if (index) return
    Promise.all(
      CATEGORIES.map(async (cat) => {
        try {
          const d = await apiGet<{ items: SavedItem[] }>(`/api/${cat}/collection/?all=1`)
          return d.items.map((it): Hit => ({
            key: `${cat}-${it.id}`,
            to: savedItemLink(cat, it),
            title: it.title,
            cover: it.cover_url || null,
            section: SECTIONS[cat].label,
            accent: SECTIONS[cat].accent,
            icon: SECTIONS[cat].icon,
            rating: it.rating,
          }))
        } catch {
          return []
        }
      }),
    ).then((groups) => setIndex(groups.flat()))
  }, [open, index])

  const hits = useMemo(() => {
    const query = q.trim().toLowerCase()
    if (!index || query.length < 2) return []
    const words = query.split(/\s+/)
    return index
      .filter((h) => words.every((w) => h.title.toLowerCase().includes(w)))
      .slice(0, 10)
  }, [index, q])

  useEffect(() => setSel(0), [q])

  function go(hit: Hit) {
    setOpen(false)
    navigate(hit.to)
  }

  function onInputKey(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, hits.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)) }
    else if (e.key === 'Enter' && hits[sel]) go(hits[sel])
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={styles.backdrop}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <motion.div
            className={styles.palette}
            initial={{ opacity: 0, y: -14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            <div className={styles.inputRow}>
              <span className={styles.lens}>🔍</span>
              <input
                ref={inputRef}
                value={q}
                placeholder="Search my castle… (games, movies, TV, anime…)"
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={onInputKey}
              />
              <kbd>esc</kbd>
            </div>
            {!index && <p className={styles.hint}>Indexing your collections…</p>}
            {index && q.trim().length >= 2 && hits.length === 0 && (
              <p className={styles.hint}>No titles match.</p>
            )}
            {hits.length > 0 && (
              <ul className={styles.results}>
                {hits.map((h, i) => (
                  <li key={h.key}>
                    <button
                      className={i === sel ? `${styles.row} ${styles.rowSel}` : styles.row}
                      onMouseEnter={() => setSel(i)}
                      onClick={() => go(h)}
                    >
                      {h.cover ? <img src={h.cover} alt="" /> : <span className={styles.ph}>{h.icon}</span>}
                      <span className={styles.rowTitle}>{h.title}</span>
                      {h.rating != null && <span className={styles.rowRating}>★ {h.rating}</span>}
                      <span className={styles.chip} style={{ '--accent': h.accent } as React.CSSProperties}>
                        {h.section}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
