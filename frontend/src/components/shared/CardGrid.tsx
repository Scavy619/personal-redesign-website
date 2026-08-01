import { useAutoAnimate } from '@formkit/auto-animate/react'
import styles from './CardGrid.module.css'

export function CardGrid({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  const [parent] = useAutoAnimate({ duration: 260, easing: 'ease-out' })
  return (
    <div className={`${styles.grid} ${wide ? styles.gridWide : ''}`} ref={parent as React.Ref<HTMLDivElement>}>
      {children}
    </div>
  )
}
