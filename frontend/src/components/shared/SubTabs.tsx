import { NavLink } from 'react-router-dom'
import type { SubTab } from '../../nav'
import styles from './SubTabs.module.css'

export function SubTabs({ tabs }: { tabs: SubTab[] }) {
  return (
    <div className={styles.row}>
      {tabs.map((t) => (
        <NavLink
          key={t.path}
          to={t.path}
          end={t.exact}
          className={({ isActive }) => (isActive ? `${styles.pill} ${styles.active}` : styles.pill)}
        >
          {t.label}
        </NavLink>
      ))}
    </div>
  )
}
