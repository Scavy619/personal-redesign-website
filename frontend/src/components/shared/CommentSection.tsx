import { useState } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../../api/auth'
import { createComment, deleteComment, useComments, type CommentData } from '../../api/hooks'
import { AuthModal } from './AuthModal'
import { Toast } from './Toast'
import styles from './CommentSection.module.css'

interface Props {
  item?: number
  post?: number
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

export function CommentSection({ item, post }: Props) {
  const { user } = useAuth()
  const { data, refresh } = useComments({ item, post })
  const [body, setBody] = useState('')
  const [replyTo, setReplyTo] = useState<number | null>(null)
  const [replyBody, setReplyBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [authOpen, setAuthOpen] = useState(false)

  const comments = data?.comments ?? []
  const topLevel = comments.filter((c) => c.parent === null)
  const repliesOf = (id: number) => comments.filter((c) => c.parent === id)

  async function submit(text: string, parent?: number) {
    const trimmed = text.trim()
    if (!trimmed || busy) return
    setBusy(true)
    try {
      await createComment({ item, post, parent, body: trimmed })
      setBody('')
      setReplyTo(null)
      setReplyBody('')
      refresh()
    } catch (e) {
      setToast(e instanceof Error ? e.message : 'Could not post that comment.')
    } finally {
      setBusy(false)
    }
  }

  async function remove(id: number) {
    try {
      await deleteComment(id)
      refresh()
    } catch (e) {
      setToast(e instanceof Error ? e.message : 'Could not delete that comment.')
    }
  }

  function CommentRow({ c, isReply }: { c: CommentData; isReply?: boolean }) {
    const canDelete = user && (user.is_staff || user.username === c.author)
    return (
      <motion.div
        className={isReply ? `${styles.comment} ${styles.reply}` : styles.comment}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className={styles.meta}>
          <span className={c.author_is_staff ? styles.authorStaff : styles.author}>
            {c.author_is_staff ? '⭐ ' : ''}{c.author}
          </span>
          <span className={styles.date}>{fmtDate(c.created_at)}</span>
          {!isReply && user && (
            <button
              className={styles.action}
              onClick={() => { setReplyTo(replyTo === c.id ? null : c.id); setReplyBody('') }}
            >
              {replyTo === c.id ? 'Cancel' : 'Reply'}
            </button>
          )}
          {canDelete && (
            <button className={styles.action} onClick={() => remove(c.id)}>Delete</button>
          )}
        </div>
        <p className={styles.body}>{c.body}</p>
      </motion.div>
    )
  }

  return (
    <section className={`glass ${styles.panel}`}>
      <h2 className={styles.heading}>💬 Comments {comments.length > 0 && <span className={styles.count}>{comments.length}</span>}</h2>

      {topLevel.length === 0 && (
        <p className={styles.empty}>No comments yet — be the first to say something.</p>
      )}

      {topLevel.map((c) => (
        <div key={c.id}>
          <CommentRow c={c} />
          {repliesOf(c.id).map((r) => <CommentRow key={r.id} c={r} isReply />)}
          {replyTo === c.id && (
            <div className={`${styles.composer} ${styles.reply}`}>
              <textarea
                rows={2}
                value={replyBody}
                placeholder={`Reply to ${c.author}…`}
                onChange={(e) => setReplyBody(e.target.value)}
                maxLength={2000}
                autoFocus
              />
              <button
                className="btn-accent"
                onClick={() => submit(replyBody, c.id)}
                disabled={busy || !replyBody.trim()}
              >
                {busy ? 'Posting…' : 'Post reply'}
              </button>
            </div>
          )}
        </div>
      ))}

      {user ? (
        <div className={styles.composer}>
          <textarea
            rows={3}
            value={body}
            placeholder="Share your thoughts…"
            onChange={(e) => setBody(e.target.value)}
            maxLength={2000}
          />
          <button
            className="btn-accent"
            onClick={() => submit(body)}
            disabled={busy || !body.trim()}
          >
            {busy ? 'Posting…' : 'Post comment'}
          </button>
        </div>
      ) : (
        <button className="btn-accent" onClick={() => setAuthOpen(true)}>
          🔑 Log in to comment
        </button>
      )}

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <Toast message={toast} onDismiss={() => setToast(null)} />
    </section>
  )
}
