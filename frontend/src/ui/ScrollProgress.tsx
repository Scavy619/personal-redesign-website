import { motion, useScroll, useSpring } from 'framer-motion'

/** Thin accent progress bar pinned under the header. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.001 })
  return (
    <motion.div
      style={{
        scaleX,
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: 2,
        transformOrigin: '0 0',
        zIndex: 60,
        background: 'linear-gradient(90deg, var(--accent), var(--accent-2))',
      }}
    />
  )
}
