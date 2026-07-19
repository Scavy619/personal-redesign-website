import confetti from 'canvas-confetti'
import { prefersReducedMotion } from './useReducedMotion'

/** Small celebratory burst — used when a title earns a great verdict. */
export function celebrate() {
  if (prefersReducedMotion()) return
  confetti({
    particleCount: 70,
    spread: 68,
    startVelocity: 34,
    origin: { y: 0.7 },
    colors: ['#8b5cf6', '#ec4899', '#f59e0b', '#22c55e', '#38bdf8'],
    scalar: 0.9,
  })
}
