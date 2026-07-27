import { useState } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../../api/auth'
import { saveItem } from '../../api/hooks'

interface Props {
  category: string
  extId: string
  initialSaved: boolean
  label: string
  onSaved?: (message: string) => void
}

export function SaveButton({ category, extId, initialSaved, label, onSaved }: Props) {
  const { user } = useAuth()
  const [saved, setSaved] = useState(initialSaved)
  const [busy, setBusy] = useState(false)

  if (!user?.is_staff) return null

  async function handleClick() {
    if (saved || busy) return
    setBusy(true)
    try {
      const res = await saveItem(category, extId)
      setSaved(true)
      onSaved?.(res.message)
    } catch {
      onSaved?.('Could not save — please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <motion.button
      className="btn-accent"
      onClick={handleClick}
      disabled={saved || busy}
      whileTap={{ scale: 0.92 }}
      animate={saved ? { scale: [1, 1.12, 1] } : undefined}
      transition={{ type: 'spring', stiffness: 500, damping: 18 }}
    >
      {saved ? '✔ In your collection' : busy ? 'Saving…' : `＋ Save to ${label}`}
    </motion.button>
  )
}
