import { useMemo, useState } from 'react'
import { useFetch, useCategoryConfig } from '../api/hooks'
import { CardGrid } from '../components/shared/CardGrid'
import { ItemCard } from '../components/shared/ItemCard'
import { AddTitleModal } from '../components/shared/AddTitleModal'
import { Loading, Notice } from '../components/shared/Notice'
import { Shelf } from '../components/shared/Shelf'
import { SubTabs } from '../components/shared/SubTabs'
import { Toast } from '../components/shared/Toast'
import { savedItemLink } from '../nav'
import type { SubTab } from '../nav'
import type { SavedItem } from '../types'
import styles from './CategoryPage.module.css'

interface Props {
  /** Django category slug, e.g. "tv-anime". */
  category: string
  subtabs?: SubTab[]
  wallTitle?: string
}

export function CategoryPage({ category, subtabs, wallTitle }: Props) {
  const cfg = useCategoryConfig(category)
  const { data, loading, error, refresh } = useFetch<{ items: SavedItem[] }>(
    `/api/${category}/collection/?all=1`,
  )
  const [filter, setFilter] = useState('')
  const [adding, setAdding] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const items = data?.items ?? []
  const recent = items.slice(0, 12)
  const wall = useMemo(() => {
    const f = filter.trim().toLowerCase()
    return f ? items.filter((i) => i.title.toLowerCase().includes(f)) : items
  }, [items, filter])

  if (!cfg) return <Loading />

  return (
    <div className={category === 'books' ? 'booksCozy' : undefined}>
      <div className={styles.head}>
        <div>
          <h1 className={styles.title}>
            <span className={styles.icon}>{cfg.icon}</span> {cfg.label}
          </h1>
          <p className={styles.tagline}>{cfg.tagline}</p>
        </div>
        <button className="btn-accent" onClick={() => setAdding(true)}>＋ Add title</button>
      </div>

      {subtabs && <SubTabs tabs={subtabs} />}

      {loading && <Loading />}
      {error && <Notice>Could not load the collection.</Notice>}

      {!loading && items.length === 0 && (
        <Notice>Nothing here yet — hit “＋ Add title” to start this shelf.</Notice>
      )}

      {recent.length > 0 && (
        <Shelf
          title="Recently added"
          icon={cfg.icon}
          items={recent.map((it) => ({
            key: it.id,
            to: savedItemLink(category, it),
            title: it.title,
            cover: it.cover_url || null,
            rating: it.rating,
          }))}
        />
      )}

      {items.length > 0 && (
        <>
          <h2 className="section-title">{wallTitle ?? `All ${cfg.label.toLowerCase()}`} · {items.length}</h2>
          {items.length > 12 && (
            <input
              className={`glass ${styles.filterInput}`}
              type="search"
              placeholder={`Filter ${cfg.label.toLowerCase()}…`}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label="Filter collection"
            />
          )}
          {wall.length === 0 && <Notice>No titles match “{filter}”.</Notice>}
          <CardGrid>
            {wall.map((item, i) => (
              <ItemCard
                key={item.id}
                to={savedItemLink(category, item)}
                title={item.title}
                cover={item.cover_url || null}
                subtitle={item.rating != null ? `★ ${item.rating}/10` : null}
                icon={cfg.icon}
                index={Math.min(i, 24)}
              />
            ))}
          </CardGrid>
        </>
      )}

      <AddTitleModal
        category={category}
        label={cfg.label}
        placeholder={cfg.placeholder}
        open={adding}
        onClose={() => setAdding(false)}
        onAdded={(msg) => { setToast(msg); refresh() }}
      />
      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}
