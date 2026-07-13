import styles from './Skeleton.module.css'

export function Skeleton({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`${styles.skeleton} ${className}`} style={style} aria-hidden />
}

/** A shelf-shaped loading placeholder. */
export function ShelfSkeleton() {
  return (
    <div className={styles.shelfRow}>
      {Array.from({ length: 7 }, (_, i) => (
        <Skeleton key={i} className={styles.poster} />
      ))}
    </div>
  )
}
