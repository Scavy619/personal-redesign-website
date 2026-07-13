import styles from './Notice.module.css'

export function Notice({ children }: { children: React.ReactNode }) {
  return <div className={`glass ${styles.notice}`}>{children}</div>
}

export function Loading() {
  return (
    <div className={styles.loading}>
      <span className={styles.dot} />
      <span className={styles.dot} />
      <span className={styles.dot} />
    </div>
  )
}
