import { useAutoAnimate } from '@formkit/auto-animate/react'
import styles from './CardGrid.module.css'

export function CardGrid({ children }: { children: React.ReactNode }) {
  const [parent] = useAutoAnimate({ duration: 260, easing: 'ease-out' })
  return (
    <div className={styles.grid} ref={parent as React.Ref<HTMLDivElement>}>
      {children}
    </div>
  )
}
