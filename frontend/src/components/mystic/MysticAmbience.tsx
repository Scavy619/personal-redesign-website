import { useEffect, useRef, useState } from 'react'
import styles from './MysticAmbience.module.css'

/** Hidden-world ambience: drifting fog, golden particles, ancient symbols,
 *  and an ambient-music toggle (UI placeholder — no audio yet). */
export function MysticAmbience() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [music, setMusic] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    const dots = Array.from({ length: 34 }, () => ({
      x: Math.random(), y: Math.random(),
      r: 0.6 + Math.random() * 1.8,
      vy: 0.0002 + Math.random() * 0.0006,
      vx: (Math.random() - 0.5) * 0.0003,
      tw: Math.random() * Math.PI * 2,
    }))

    const cv = canvas
    const c2 = ctx
    function resize() {
      cv.width = cv.offsetWidth
      cv.height = cv.offsetHeight
    }
    resize()
    window.addEventListener('resize', resize)

    function tick(t: number) {
      c2.clearRect(0, 0, cv.width, cv.height)
      for (const d of dots) {
        d.y -= d.vy
        d.x += d.vx
        if (d.y < -0.02) { d.y = 1.02; d.x = Math.random() }
        const alpha = 0.25 + 0.35 * Math.abs(Math.sin(t / 900 + d.tw))
        c2.beginPath()
        c2.arc(d.x * cv.width, d.y * cv.height, d.r, 0, Math.PI * 2)
        c2.fillStyle = `rgba(234, 179, 8, ${alpha})`
        c2.shadowColor = 'rgba(234, 179, 8, 0.8)'
        c2.shadowBlur = 6
        c2.fill()
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize) }
  }, [])

  return (
    <>
      <div className={styles.fogA} aria-hidden />
      <div className={styles.fogB} aria-hidden />
      <canvas ref={canvasRef} className={styles.particles} aria-hidden />
      <div className={styles.symbols} aria-hidden>ᚠ ☽ ✦ ᛟ ✦ ☾ ᚱ</div>
      <button
        className={styles.music}
        onClick={() => setMusic((m) => !m)}
        title="Ambient music (coming soon)"
      >
        {music ? '🔊' : '🔇'} ambience <span className={styles.soon}>soon</span>
      </button>
    </>
  )
}
