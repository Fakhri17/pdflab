<script setup>
import { onMounted, onUnmounted, ref } from 'vue'

const props = defineProps({
  color: { type: String, default: '#161513' },
})
const emit = defineEmits(['change'])

// Drawn at 3x the on-screen size so the signature stays sharp when the PDF is printed.
const QUALITY = 3
const canvas = ref(null)
let context = null
let drawing = false
let last = null
let hasStrokes = false
let resizeObserver = null

function setStrokes(value) {
  hasStrokes = value
  emit('change', value)
}

function setupCanvas() {
  const element = canvas.value
  const { width, height } = element.getBoundingClientRect()
  if (!width || !height) return
  element.width = Math.round(width * QUALITY)
  element.height = Math.round(height * QUALITY)
  context = element.getContext('2d')
  context.setTransform(QUALITY, 0, 0, QUALITY, 0, 0)
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.lineWidth = 2.2
  setStrokes(false)
}

function point(event) {
  const rect = canvas.value.getBoundingClientRect()
  return { x: event.clientX - rect.left, y: event.clientY - rect.top }
}

function start(event) {
  if (!context) setupCanvas()
  drawing = true
  last = point(event)
  canvas.value.setPointerCapture(event.pointerId)
  context.strokeStyle = props.color
  context.fillStyle = props.color
  context.beginPath()
  context.arc(last.x, last.y, context.lineWidth / 2, 0, Math.PI * 2)
  context.fill()
  if (!hasStrokes) setStrokes(true)
}

function move(event) {
  if (!drawing) return
  const next = point(event)
  context.beginPath()
  context.moveTo(last.x, last.y)
  context.lineTo(next.x, next.y)
  context.stroke()
  last = next
}

function end() {
  drawing = false
}

function clear() {
  if (!context) return
  context.clearRect(0, 0, canvas.value.width / QUALITY, canvas.value.height / QUALITY)
  setStrokes(false)
}

function finish() {
  if (!hasStrokes) return Promise.resolve(null)
  const { width, height } = canvas.value
  const pixels = context.getImageData(0, 0, width, height).data
  let top = height
  let left = width
  let right = -1
  let bottom = -1
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (pixels[(y * width + x) * 4 + 3] === 0) continue
      if (x < left) left = x
      if (x > right) right = x
      if (y < top) top = y
      if (y > bottom) bottom = y
    }
  }
  if (right < 0) return Promise.resolve(null)

  const output = document.createElement('canvas')
  output.width = right - left + 1
  output.height = bottom - top + 1
  output
    .getContext('2d')
    .drawImage(canvas.value, left, top, output.width, output.height, 0, 0, output.width, output.height)
  const rect = { x: left / width, y: top / height, width: output.width / width }

  return new Promise((resolve) => {
    output.toBlob((blob) => {
      clear()
      resolve(
        blob ? { source: { blob, type: 'png', width: output.width, height: output.height }, rect } : null,
      )
    }, 'image/png')
  })
}

defineExpose({ clear, finish })

onMounted(() => {
  setupCanvas()
  resizeObserver = new ResizeObserver(() => {
    if (!hasStrokes) setupCanvas()
  })
  resizeObserver.observe(canvas.value)
})
onUnmounted(() => resizeObserver?.disconnect())
</script>

<template>
  <canvas
    ref="canvas"
    class="absolute inset-0 z-20 size-full cursor-crosshair touch-none"
    aria-label="Gambar tanda tangan langsung di halaman"
    @pointerdown.prevent="start"
    @pointermove="move"
    @pointerup="end"
    @pointercancel="end"
  />
</template>
