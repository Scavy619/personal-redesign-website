import { useState } from 'react'
import { AddTitleModal } from './AddTitleModal'
import { Toast } from './Toast'
import { SECTIONS } from '../../nav'
import styles from './GlobalAdd.module.css'

/** Header "＋ Add" button: add a title to any collection from anywhere. */
export function GlobalAdd() {
  const [open, setOpen] = useState(false)
  const [category, setCategory] = useState('games')
  const [toast, setToast] = useState<string | null>(null)
  const sec = SECTIONS[category]

  return (
    <>
      <button className={styles.addBtn} onClick={() => setOpen(true)} title="Add a title to any collection">
        ＋ Add
      </button>
      <AddTitleModal
        category={category}
        label={sec.label}
        placeholder={`Search ${sec.label.toLowerCase()}…`}
        open={open}
        onClose={() => setOpen(false)}
        onAdded={setToast}
        header={
          <div className={styles.pickRow} style={{ '--accent': sec.accent } as React.CSSProperties}>
            {Object.entries(SECTIONS).map(([slug, s]) => (
              <button
                key={slug}
                className={slug === category ? `${styles.pick} ${styles.pickOn}` : styles.pick}
                style={{ '--accent': s.accent } as React.CSSProperties}
                onClick={() => setCategory(slug)}
                title={s.label}
              >
                {s.icon} {s.label}
              </button>
            ))}
          </div>
        }
      />
      <Toast message={toast} onDismiss={() => setToast(null)} />
    </>
  )
}
