import { useEffect, useRef } from 'react'

export function NeuralMotion() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    let frame = 0
    let animationId = 0
    const points = Array.from({ length: 42 }, (_, index) => ({
      x: ((index * 97) % 100) / 100,
      y: ((index * 53 + 19) % 100) / 100,
      size: 1 + (index % 3) * 0.7,
      phase: index * 0.47
    }))

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(rect.width * ratio)
      canvas.height = Math.round(rect.height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
    }

    const draw = () => {
      frame += 0.012
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      context.clearRect(0, 0, width, height)

      const glow = context.createRadialGradient(width * 0.52, height * 0.48, 0, width * 0.52, height * 0.48, width * 0.48)
      glow.addColorStop(0, 'rgba(30,183,242,.22)')
      glow.addColorStop(0.5, 'rgba(49,88,237,.08)')
      glow.addColorStop(1, 'rgba(7,17,31,0)')
      context.fillStyle = glow
      context.fillRect(0, 0, width, height)

      const positioned = points.map((point) => ({
        ...point,
        px: point.x * width + Math.sin(frame * 1.4 + point.phase) * 13,
        py: point.y * height + Math.cos(frame * 1.1 + point.phase) * 11
      }))

      positioned.forEach((point, index) => {
        positioned.slice(index + 1).forEach((other) => {
          const distance = Math.hypot(point.px - other.px, point.py - other.py)
          if (distance < 145) {
            context.beginPath()
            context.moveTo(point.px, point.py)
            context.lineTo(other.px, other.py)
            context.strokeStyle = `rgba(102,213,255,${(1 - distance / 145) * 0.16})`
            context.lineWidth = 0.8
            context.stroke()
          }
        })
      })

      positioned.forEach((point) => {
        context.beginPath()
        context.arc(point.px, point.py, point.size, 0, Math.PI * 2)
        context.fillStyle = 'rgba(111,225,255,.9)'
        context.shadowColor = '#58d7ff'
        context.shadowBlur = 10
        context.fill()
        context.shadowBlur = 0
      })

      animationId = requestAnimationFrame(draw)
    }

    resize()
    draw()
    window.addEventListener('resize', resize)
    return () => {
      window.removeEventListener('resize', resize)
      cancelAnimationFrame(animationId)
    }
  }, [])

  return <canvas ref={canvasRef} className="neural-motion-canvas" aria-label="Animated AI neural network" />
}
