import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import styles from './SearchBar.module.css'

export function SearchBar({ placeholder }: { placeholder?: string }) {
  const [params, setParams] = useSearchParams()
  const [value, setValue] = useState(params.get('q') ?? '')
  const active = (params.get('q') ?? '').trim()

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const q = value.trim()
    setParams(q ? { q } : {})
  }

  function clear() {
    setValue('')
    setParams({})
  }

  return (
    <form className={styles.form} onSubmit={submit} role="search">
      <input
        className={`glass ${styles.input}`}
        type="search"
        value={value}
        placeholder={placeholder ?? 'Search…'}
        onChange={(e) => setValue(e.target.value)}
      />
      <button type="submit" className="btn-accent">Search</button>
      {active && (
        <button type="button" className={styles.clear} onClick={clear}>
          Clear
        </button>
      )}
    </form>
  )
}
