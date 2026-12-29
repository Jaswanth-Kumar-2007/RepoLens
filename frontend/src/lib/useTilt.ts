import { useEffect } from 'react'

const TARGETS = '.feature-card,.stats>div,.panel,.bookmark-card,.program-card,.next-step,.work-list,.demo-callout,.install-steps>div,.auth-gate-card'

/** Pointer-driven 3D tilt for card-like elements, by event delegation (one listener). */
export function useTilt(enabled = true) {
  useEffect(() => {
    if (!enabled || window.matchMedia('(prefers-reduced-motion: reduce), (pointer: coarse)').matches) return
    let active: HTMLElement | null = null
    const reset = (el: HTMLElement | null) => { if (el) { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg') } }
    const onMove = (event: PointerEvent) => {
      const el = (event.target as Element | null)?.closest<HTMLElement>(TARGETS) ?? null
      if (el !== active) { reset(active); active = el }
      if (!el) return
      const box = el.getBoundingClientRect()
      const x = (event.clientX - box.left) / box.width - 0.5
      const y = (event.clientY - box.top) / box.height - 0.5
      const max = Math.min(7, 2400 / Math.max(box.width, 1)) // big surfaces tilt less
      el.style.setProperty('--ry', `${(x * max).toFixed(2)}deg`)
      el.style.setProperty('--rx', `${(-y * max).toFixed(2)}deg`)
      el.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`)
      el.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`)
    }
    const onLeave = () => { reset(active); active = null }
    document.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    return () => { document.removeEventListener('pointermove', onMove); document.removeEventListener('pointerleave', onLeave); reset(active) }
  }, [enabled])
}
