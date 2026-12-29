import { useEffect, useRef } from 'react'

// A small dependency-free 3D scene: three gyroscope rings, a latitude-line core and
// orbiting "repository" nodes, projected with a simple perspective camera onto a
// 2D canvas. It follows the pointer, pauses when the tab is hidden, and draws a
// single still frame when the user prefers reduced motion.
type Vec = [number, number, number]
const MINT = '115,224,180'
const VIOLET = '139,123,232'

const circle = (radius: number, steps: number, tilt: number): Vec[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps) * Math.PI * 2
    const x = Math.cos(a) * radius
    const y = Math.sin(a) * radius
    return [x, y * Math.cos(tilt), y * Math.sin(tilt)] as Vec
  })

function rotate([x, y, z]: Vec, rx: number, ry: number, rz: number): Vec {
  let t = x * Math.cos(rz) - y * Math.sin(rz)
  y = x * Math.sin(rz) + y * Math.cos(rz)
  x = t
  t = y * Math.cos(rx) - z * Math.sin(rx)
  z = y * Math.sin(rx) + z * Math.cos(rx)
  y = t
  t = x * Math.cos(ry) + z * Math.sin(ry)
  z = -x * Math.sin(ry) + z * Math.cos(ry)
  return [t, y, z]
}

export default function LensScene({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const rings = [circle(1, 120, 0), circle(0.82, 100, Math.PI / 2.6), circle(0.64, 90, -Math.PI / 3.2)]
    const core: Vec[][] = [-0.6, -0.3, 0, 0.3, 0.6].map((lat) => {
      const r = Math.sqrt(1 - lat * lat) * 0.38
      return circle(r, 48, 0).map(([x, y]) => [x, lat * 0.38, y] as Vec)
    })
    const nodes = Array.from({ length: 46 }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 46)
      const theta = Math.PI * (1 + Math.sqrt(5)) * i
      const radius = 1.15 + (i % 5) * 0.12
      return { p: [Math.cos(theta) * Math.sin(phi) * radius, Math.cos(phi) * radius, Math.sin(theta) * Math.sin(phi) * radius] as Vec, hue: i % 3 === 0 ? VIOLET : MINT }
    })

    let width = 0, height = 0, frame = 0, raf = 0
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth; height = canvas.clientHeight
      canvas.width = width * dpr; canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    function draw(time: number) {
      pointer.x += (pointer.tx - pointer.x) * 0.05
      pointer.y += (pointer.ty - pointer.y) * 0.05
      ctx!.clearRect(0, 0, width, height)
      const scale = Math.min(width, height) * 0.36
      const cx = width > 760 ? width * 0.68 : width / 2
      const cy = height * (width > 760 ? 0.48 : 0.34)
      const rx = 0.5 + pointer.y * 0.5 + Math.sin(time / 6000) * 0.1
      const ry = time / 9000 + pointer.x * 0.8
      const project = (point: Vec, spin: number) => {
        const [x, y, z] = rotate(point, rx, ry + spin, time / 14000)
        const depth = 3.2 / (3.2 - z)
        return { x: cx + x * scale * depth, y: cy + y * scale * depth, depth, z }
      }
      const line = (points: Vec[], spin: number, color: string, alpha: number, widthPx = 1) => {
        ctx!.beginPath()
        points.forEach((point, i) => { const q = project(point, spin); if (i) ctx!.lineTo(q.x, q.y); else ctx!.moveTo(q.x, q.y) })
        ctx!.strokeStyle = `rgba(${color},${alpha})`
        ctx!.lineWidth = widthPx
        ctx!.stroke()
      }
      rings.forEach((ring, i) => line(ring, i * 0.9, i === 1 ? VIOLET : MINT, 0.5 - i * 0.1, 1.4))
      core.forEach((ring) => line(ring, 0, MINT, 0.28))
      // a soft glow behind the core
      const glow = ctx!.createRadialGradient(cx, cy, 0, cx, cy, scale * 0.7)
      glow.addColorStop(0, `rgba(${MINT},0.22)`); glow.addColorStop(1, `rgba(${MINT},0)`)
      ctx!.fillStyle = glow; ctx!.fillRect(cx - scale, cy - scale, scale * 2, scale * 2)

      const placed = nodes.map((node, i) => ({ ...project(node.p, time / 7000 + i * 0.0), hue: node.hue }))
      ctx!.lineWidth = 0.7
      placed.forEach((a, i) => {
        for (let j = i + 1; j < placed.length; j++) {
          const b = placed[j]
          const d = Math.hypot(a.x - b.x, a.y - b.y)
          if (d < scale * 0.42) {
            ctx!.strokeStyle = `rgba(${a.hue},${(1 - d / (scale * 0.42)) * 0.28 * Math.min(a.depth, b.depth)})`
            ctx!.beginPath(); ctx!.moveTo(a.x, a.y); ctx!.lineTo(b.x, b.y); ctx!.stroke()
          }
        }
      })
      placed.sort((a, b) => a.z - b.z).forEach((n) => {
        ctx!.fillStyle = `rgba(${n.hue},${0.35 + 0.55 * Math.max(0, Math.min(1, (n.z + 1.5) / 3))})`
        ctx!.beginPath(); ctx!.arc(n.x, n.y, 1.5 + n.depth * 1.5, 0, Math.PI * 2); ctx!.fill()
      })
    }

    const loop = (time: number) => { draw(time); raf = requestAnimationFrame(loop) }
    const onMove = (event: PointerEvent) => { pointer.tx = event.clientX / window.innerWidth - 0.5; pointer.ty = event.clientY / window.innerHeight - 0.5 }
    const onVisibility = () => { cancelAnimationFrame(raf); if (!document.hidden && !reduced) raf = requestAnimationFrame(loop) }
    resize()
    window.addEventListener('resize', resize)
    if (reduced) frame = requestAnimationFrame((time) => draw(time + 4000))
    else {
      window.addEventListener('pointermove', onMove)
      document.addEventListener('visibilitychange', onVisibility)
      raf = requestAnimationFrame(loop)
    }
    return () => {
      cancelAnimationFrame(raf); cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return <canvas ref={ref} className={`lens-scene ${className}`} aria-hidden="true" />
}
