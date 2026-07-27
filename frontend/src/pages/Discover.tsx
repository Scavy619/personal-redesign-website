import { useState } from 'react'
import { useAuth } from '../api/auth'
import { useFetch, saveItem } from '../api/hooks'
import { Loading, Notice } from '../components/shared/Notice'
import { SubTabs } from '../components/shared/SubTabs'
import { Toast } from '../components/shared/Toast'
import { Reveal } from '../ui/Reveal'
import { NAV, SECTIONS } from '../nav'
import type { Card } from '../types'
import styles from './Discover.module.css'

interface DiscoverRow {
  kind: 'trending' | 'because'
  category: string
  seed?: string
  genre?: string
  cards: Card[]
}

export function Discover() {
  const { user } = useAuth()
  const { data, loading, error, refresh } = useFetch<{ rows: DiscoverRow[] }>('/api/discover/')
  const [toast, setToast] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  async function add(category: string, card: Card) {
    if (!user?.is_staff) {
      setToast('Only Scavy can add titles to the castle.')
      return
    }
    const key = `${category}-${card.id}`
    if (busy) return
    setBusy(key)
    try {
      const res = await saveItem(category, card.id)
      setToast(res.message)
      refresh()
    } catch {
      setToast('Could not add that title.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div>
      <h1 className={styles.title}>🧭 Discover</h1>
      <p className={styles.tagline}>Scouting the outside world — tap any card to pull it into the castle</p>
      <SubTabs tabs={NAV[0].subtabs ?? []} />

      {loading && <Loading />}
      {error && <Notice>The scouts are resting — try again shortly.</Notice>}

      {data?.rows.map((row, ri) => {
        const sec = SECTIONS[row.category]
        return (
          <Reveal key={`${row.kind}-${row.category}`} delay={Math.min(ri * 0.04, 0.2)}>
            <section style={{ '--accent': sec?.accent } as React.CSSProperties}>
              <h2 className="section-title">
                {row.kind === 'trending'
                  ? `${sec?.icon} Trending in ${sec?.label}`
                  : `💘 Because you loved “${row.seed}” · ${row.genre}`}
              </h2>
              <div className={styles.row}>
                {row.cards.map((c) => {
                  const key = `${row.category}-${c.id}`
                  return (
                    <button
                      key={c.id}
                      className={styles.card}
                      disabled={busy !== null}
                      onClick={() => add(row.category, c)}
                      title={`Add “${c.title}” to my ${sec?.label}`}
                    >
                      {c.cover ? <img src={c.cover} alt={c.title} loading="lazy" /> : <span className={styles.ph}>{sec?.icon}</span>}
                      <span className={styles.scrim} />
                      <span className={styles.add}>{busy === key ? '…' : '＋'}</span>
                      <span className={styles.name}>{c.title}</span>
                    </button>
                  )
                })}
              </div>
            </section>
          </Reveal>
        )
      })}

      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}
