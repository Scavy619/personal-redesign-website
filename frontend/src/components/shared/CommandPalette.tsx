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
  category: string
  accent: string
  icon: string
  rating: number | null
}

const CATEGORIES = Object.keys(SECTIONS)
const RECENT_KEY = 'scavy.recentSearches'

/** Subsequence fuzzy score: lower is better, null = no match. */
function fuzzy(query: string, title: string): number | null {
  const q = query.toLowerCase()
  const t = title.toLowerCase()
  const sub = t.indexOf(q)
  if (sub >= 0) return sub // substring match, earlier = better
  let ti = 0
  let gaps = 0
  for (const ch of q) {
    const found = t.indexOf(ch, ti)
    if (found < 0) return null
    gaps += found - ti
    ti = found + 1
  }
  return 100 + gaps // subsequence match, fewer gaps = better
}

function readRecents(): string[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') } catch { return [] }
}

function pushRecentSearch(q: string) {
  try {
    const next = [q, ...readRecents().filter((r) => r !== q)].slice(0, 6)
    localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch { /* fine */ }
}

export function CommandPalette() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const [filter, setFilter] = useState<string | null>(null)
  const [index, setIndex] = useState<Hit[] | null>(null)
  const [recents, setRecents] = useState<string[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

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

  useEffect(() => {
    if (!open) return
    setQ('')
    setSel(0)
    setFilter(null)
    setRecents(readRecents())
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
            category: cat,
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
    const query = q.trim()
    if (!index || query.length < 2) return []
    return index
      .filter((h) => !filter || h.category === filter)
      .map((h) => ({ h, s: fuzzy(query, h.title) }))
      .filter((x): x is { h: Hit; s: number } => x.s !== null)
      .sort((a, b) => a.s - b.s)
      .slice(0, 10)
      .map((x) => x.h)
  }, [index, q, filter])

  useEffect(() => setSel(0), [q, filter])

  function go(hit: Hit) {
    pushRecentSearch(q.trim())
    setOpen(false)
    navigate(hit.to)
  }

  function onInputKey(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, hits.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)) }
    else if (e.key === 'Enter' && hits[sel]) go(hits[sel])
    else if (e.key === 'Tab') {
      e.preventDefault()
      const i = filter ? CATEGORIES.indexOf(filter) : -1
      setFilter(i + 1 >= CATEGORIES.length ? null : CATEGORIES[i + 1])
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
              <button className={styles.mic} title="Voice search (coming soon)" disabled>🎤</button>
              <kbd>esc</kbd>
            </div>

            <div className={styles.filters}>
              <button
                className={!filter ? `${styles.filterChip} ${styles.filterOn}` : styles.filterChip}
                onClick={() => setFilter(null)}
              >
                All
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  className={filter === cat ? `${styles.filterChip} ${styles.filterOn}` : styles.filterChip}
                  style={{ '--accent': SECTIONS[cat].accent } as React.CSSProperties}
                  onClick={() => setFilter(filter === cat ? null : cat)}
                >
                  {SECTIONS[cat].icon} {SECTIONS[cat].label}
                </button>
              ))}
            </div>

            {!index && <p className={styles.hint}>Indexing your collections…</p>}

            {index && q.trim().length < 2 && recents.length > 0 && (
              <div className={styles.recents}>
                <span className={styles.recentsLabel}>Recent</span>
                {recents.map((r) => (
                  <button key={r} className={styles.recent} onClick={() => setQ(r)}>{r}</button>
                ))}
              </div>
            )}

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

            <div className={styles.footer}>
              <span>↑↓ navigate · ↵ open · tab filter</span>
              <span className={styles.aiSlot}>✨ AI answers — coming soon</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
