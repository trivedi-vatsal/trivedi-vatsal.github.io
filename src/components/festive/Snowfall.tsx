import { useEffect, useRef, useState } from 'react'

import {
  SNOW_EVENT,
  isFestiveSeason,
  isSnowEnabled,
  prefersReducedMotion,
} from './festive'

type Flake = {
  kind: 'dot' | 'crystal'
  x: number
  y: number
  // dot: radius in px; crystal: full width in px
  size: number
  speed: number
  sway: number
  phase: number
  alpha: number
  rotation: number
  spin: number
  // extra velocity from the cursor push or a click burst; decays each frame
  vx: number
  vy: number
  // burst flakes are removed once they leave the screen instead of recycled
  burst?: boolean
}

type Sprites = { dot: HTMLCanvasElement; crystal: HTMLCanvasElement }

const CRYSTAL_SHARE = 0.16
const PUSH_RADIUS = 120
const PUSH_FORCE = 0.9
const DAMPING = 0.93
const BURST_COUNT = 16
const MAX_BURST_FLAKES = 160
const SPRITE = 64

// Soft round flake: a bright core that fades out, so it reads as fluffy snow
// rather than a hard pixel. In light mode it gets a blue-grey rim so a white
// flake still shows on a white page.
function makeDotSprite(dark: boolean) {
  const c = document.createElement('canvas')
  c.width = c.height = SPRITE
  const g = c.getContext('2d')!
  const half = SPRITE / 2
  const grad = g.createRadialGradient(half, half, 0, half, half, half)
  if (dark) {
    grad.addColorStop(0, 'rgba(255,255,255,1)')
    grad.addColorStop(0.3, 'rgba(255,255,255,0.95)')
    grad.addColorStop(0.55, 'rgba(225,238,255,0.35)')
    grad.addColorStop(1, 'rgba(225,238,255,0)')
  } else {
    grad.addColorStop(0, 'rgba(255,255,255,1)')
    grad.addColorStop(0.15, 'rgba(240,246,253,1)')
    grad.addColorStop(0.4, 'rgba(170,192,220,0.85)')
    grad.addColorStop(0.7, 'rgba(170,192,220,0.2)')
    grad.addColorStop(1, 'rgba(170,192,220,0)')
  }
  g.fillStyle = grad
  g.fillRect(0, 0, SPRITE, SPRITE)
  return c
}

// Six-armed snowflake with small side branches on each arm.
function makeCrystalSprite(dark: boolean) {
  const c = document.createElement('canvas')
  c.width = c.height = SPRITE
  const g = c.getContext('2d')!
  g.translate(SPRITE / 2, SPRITE / 2)
  g.lineCap = 'round'
  g.lineWidth = 3.2
  g.strokeStyle = dark ? '#ffffff' : '#8ea9cb'
  if (dark) {
    g.shadowColor = 'rgba(200,225,255,0.9)'
    g.shadowBlur = 6
  }
  const arm = SPRITE / 2 - 6
  for (let i = 0; i < 6; i++) {
    g.save()
    g.rotate((i * Math.PI) / 3)
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(0, -arm)
    for (const [at, len] of [
      [0.45, 9],
      [0.72, 6],
    ]) {
      const y = -arm * at
      g.moveTo(0, y)
      g.lineTo(-len * 0.8, y - len * 0.8)
      g.moveTo(0, y)
      g.lineTo(len * 0.8, y - len * 0.8)
    }
    g.stroke()
    g.restore()
  }
  return c
}

function makeFlake(w: number, h: number, anywhere: boolean): Flake {
  const crystal = Math.random() < CRYSTAL_SHARE
  // depth 0 = far (small, slow, faint), 1 = near (big, fast, bright)
  const depth = Math.pow(Math.random(), 1.6)
  const size = crystal ? 9 + depth * 12 : 1.4 + depth * 3.6
  return {
    kind: crystal ? 'crystal' : 'dot',
    x: Math.random() * w,
    y: anywhere ? Math.random() * h : -size * 2,
    size,
    speed: 0.35 + depth * 1.1 + Math.random() * 0.15,
    sway: 0.3 + Math.random() * 0.7,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.45 + depth * 0.55,
    rotation: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.02,
    vx: 0,
    vy: 0,
  }
}

function makeBurstFlake(x: number, y: number): Flake {
  const angle = Math.random() * Math.PI * 2
  const power = Math.random() * 3 + 2
  const crystal = Math.random() < 0.35
  return {
    kind: crystal ? 'crystal' : 'dot',
    x,
    y,
    size: crystal ? 10 + Math.random() * 8 : 2 + Math.random() * 2.5,
    speed: 0.6 + Math.random() * 0.5,
    sway: 0.3 + Math.random() * 0.5,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.75 + Math.random() * 0.25,
    rotation: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.08,
    vx: Math.cos(angle) * power,
    // a little upward bias so the puff "pops"
    vy: Math.sin(angle) * power - 1.5,
    burst: true,
  }
}

function SnowfallCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [active, setActive] = useState(false)

  useEffect(() => {
    if (!isFestiveSeason() || prefersReducedMotion()) return
    setActive(isSnowEnabled())
    const onChange = (e: Event) => setActive((e as CustomEvent<boolean>).detail)
    window.addEventListener(SNOW_EVENT, onChange)
    return () => window.removeEventListener(SNOW_EVENT, onChange)
  }, [])

  useEffect(() => {
    if (!active) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const sprites: Record<'dark' | 'light', Sprites> = {
      dark: { dot: makeDotSprite(true), crystal: makeCrystalSprite(true) },
      light: { dot: makeDotSprite(false), crystal: makeCrystalSprite(false) },
    }

    let w = 0
    let h = 0
    let dpr = 1
    let flakes: Flake[] = []
    let frame = 0
    let last = performance.now()
    let mouseX = -9999
    let mouseY = -9999

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      // fewer flakes on small screens
      const count = Math.round(Math.min(130, Math.max(45, (w * h) / 11000)))
      flakes = Array.from({ length: count }, () => makeFlake(w, h, true))
    }

    const onMove = (e: PointerEvent) => {
      mouseX = e.clientX
      mouseY = e.clientY
    }
    const onLeave = () => {
      mouseX = -9999
      mouseY = -9999
    }
    // touch has no hover: stop pushing once the finger lifts
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') onLeave()
    }
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      const bursts = flakes.filter((f) => f.burst).length
      const room = Math.min(BURST_COUNT, MAX_BURST_FLAKES - bursts)
      for (let i = 0; i < room; i++) {
        flakes.push(makeBurstFlake(e.clientX, e.clientY))
      }
    }

    const tick = (now: number) => {
      // normalise to 60fps steps; cap so a background tab doesn't jump
      const dt = Math.min((now - last) / 16.67, 3)
      last = now
      const damping = Math.pow(DAMPING, dt)
      const dark = document.documentElement.classList.contains('dark')
      const sprite = dark ? sprites.dark : sprites.light

      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i]

        // push flakes away from the cursor
        const dx = f.x - mouseX
        const dy = f.y - mouseY
        const dist = Math.hypot(dx, dy)
        if (dist < PUSH_RADIUS && dist > 0.1) {
          const force = (1 - dist / PUSH_RADIUS) * PUSH_FORCE * dt
          f.vx += (dx / dist) * force
          f.vy += (dy / dist) * force
        }

        f.vx *= damping
        f.vy *= damping
        f.phase += 0.012 * dt
        f.rotation += (f.spin + f.vx * 0.01) * dt
        f.x += (Math.sin(f.phase) * f.sway + f.vx) * dt
        f.y += (f.speed + f.vy) * dt

        const reach = f.kind === 'dot' ? f.size * 2 : f.size
        if (f.y > h + reach || f.x < -reach - 20 || f.x > w + reach + 20) {
          if (f.burst) flakes.splice(i, 1)
          else flakes[i] = makeFlake(w, h, false)
          continue
        }

        ctx.globalAlpha = f.alpha
        if (f.kind === 'dot') {
          // sprite radius is 2x the flake radius to leave room for the glow
          const d = f.size * 4
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          ctx.drawImage(sprite.dot, f.x - d / 2, f.y - d / 2, d, d)
        } else {
          const cos = Math.cos(f.rotation) * dpr
          const sin = Math.sin(f.rotation) * dpr
          ctx.setTransform(cos, sin, -sin, cos, f.x * dpr, f.y * dpr)
          ctx.drawImage(
            sprite.crystal,
            -f.size / 2,
            -f.size / 2,
            f.size,
            f.size,
          )
        }
      }
      ctx.globalAlpha = 1
      frame = requestAnimationFrame(tick)
    }

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    window.addEventListener('pointercancel', onUp, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [active])

  if (!active) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60]"
    />
  )
}

// Astro calls an island's top-level component as a plain function to detect
// its renderer, so keep hooks in an inner component (as ThemeToggle does) to
// avoid React "Invalid hook call" warnings during SSR.
export function Snowfall() {
  return <SnowfallCanvas />
}
