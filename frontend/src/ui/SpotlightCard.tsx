import { useRef } from 'react'
import styles from './SpotlightCard.module.css'

/** Card whose border/glow follows the cursor (premium hover). */
export function SpotlightCard({
  className = '',
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null)

  function onMove(e: React.MouseEvent) {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${e.clientX - r.left}px`)
    el.style.setProperty('--my', `${e.clientY - r.top}px`)
  }

  return (
    <div ref={ref} onMouseMove={onMove} className={`${styles.card} ${className}`} {...rest}>
      <div className={styles.spot} aria-hidden />
      {children}
    </div>
  )
}
