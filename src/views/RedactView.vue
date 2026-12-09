<script setup>
import { onUnmounted, ref } from 'vue'
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Eraser,
  Highlighter,
  RotateCcw,
  ShieldAlert,
  Square,
  Type,
  X,
} from '@lucide/vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import Loader from '@/components/shared/Loader.vue'
import ProgressBar from '@/components/shared/ProgressBar.vue'
import { useRedactStore } from '@/stores/useRedactStore'
import { useReceiveHandoff } from '@/composables/useToolHandoff'
import { pluralize } from '@/utils/format'

const store = useRedactStore()
useReceiveHandoff(store.addFile)

const activeTool = ref('redact')
const highlightColors = [
  { value: '#fde047', label: 'Yellow' },
  { value: '#86efac', label: 'Green' },
  { value: '#f9a8d4', label: 'Pink' },
]
const highlightColor = ref(highlightColors[0].value)
const textNote = ref('')
const textColor = ref('#d23a1c')
const textSize = ref(14)

const stage = ref(null)
const draftBox = ref(null)
let drawGesture = null
let moveGesture = null

function startDraw(event) {
  if (!stage.value) return
  const rect = stage.value.getBoundingClientRect()
  const startX = (event.clientX - rect.left) / rect.width
  const startY = (event.clientY - rect.top) / rect.height

  if (activeTool.value === 'text') {
    const content = textNote.value.trim()
    if (!content) {
      store.error = 'Type a text note first, then click on the page to place it.'
      return
    }
    store.addAnnotation({
      type: 'text',
      text: content,
      color: textColor.value,
      fontSize: textSize.value,
      x: Math.min(0.92, Math.max(0, startX)),
      y: Math.min(0.95, Math.max(0, startY)),
    })
    return
  }

  store.selectedId = null
  drawGesture = { rect, startX, startY }
  draftBox.value = { x: startX, y: startY, width: 0, height: 0 }
  event.currentTarget.setPointerCapture(event.pointerId)
}

function updateDraw(event) {
  if (!drawGesture) return
  const { rect, startX, startY } = drawGesture
  const currentX = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
  const currentY = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height))
  draftBox.value = {
    x: Math.min(startX, currentX),
    y: Math.min(startY, currentY),
    width: Math.abs(currentX - startX),
    height: Math.abs(currentY - startY),
  }
}

function finishDraw() {
  if (!drawGesture) return
  const box = draftBox.value
  drawGesture = null
  draftBox.value = null
  if (!box || box.width < 0.01 || box.height < 0.01) return
  store.addAnnotation({
    type: activeTool.value,
    x: box.x,
    y: box.y,
    width: box.width,
    height: box.height,
    color: activeTool.value === 'highlight' ? highlightColor.value : '#000000',
  })
}

function beginMove(event, item) {
  if (!stage.value) return
  store.selectedId = item.id
  const rect = stage.value.getBoundingClientRect()
  const box = event.currentTarget.getBoundingClientRect()
  moveGesture = {
    id: item.id,
    rect,
    offsetX: event.clientX - box.left,
    offsetY: event.clientY - box.top,
  }
  event.currentTarget.setPointerCapture(event.pointerId)
}

function updateMove(event) {
  if (!moveGesture) return
  const { id, rect, offsetX, offsetY } = moveGesture
  store.moveAnnotation(
    id,
    (event.clientX - offsetX - rect.left) / rect.width,
    (event.clientY - offsetY - rect.top) / rect.height,
  )
}

function endMove() {
  moveGesture = null
}

function itemLabel(item) {
  if (item.type === 'redact') return `Redaction · p.${item.page}`
  if (item.type === 'highlight') return `Highlight · p.${item.page}`
  return `"${item.text.slice(0, 18)}${item.text.length > 18 ? '…' : ''}" · p.${item.page}`
}

onUnmounted(store.reset)
</script>

<template>
  <div :class="store.hasFile ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFile">
      <section class="mx-auto max-w-3xl">
        <h1 class="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          Redact &amp; Annotate<span class="text-accent">.</span>
        </h1>
        <p class="mt-4 text-base leading-7 text-muted">
          Permanently black out sensitive info, highlight passages, or add text notes directly on
          your PDF.
        </p>
        <div class="mt-10"><UploadZone :multiple="false" @files="store.addFile" /></div>
        <div
          v-if="store.error"
          class="mt-4 flex items-start gap-3 rounded-md border border-accent/30 bg-accent/5 p-4 text-sm text-accent"
          role="alert"
        >
          <AlertCircle :size="19" class="mt-0.5 shrink-0" />
          <p>{{ store.error }}</p>
        </div>
      </section>
      <ToolSeoSection tool="redact" />
    </template>

    <template v-else>
      <div class="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <h1 class="font-display text-4xl leading-none">Redact &amp; Annotate</h1>
            <p class="mt-2 truncate font-mono text-xs text-muted">
              {{ store.file.name }} · {{ pluralize(store.pageCount, 'page') }}
            </p>
          </div>
          <button
            class="inline-flex items-center gap-2 rounded-md border border-line bg-sheet px-3 py-2 text-sm font-medium text-ink/80 transition-colors hover:border-ink"
            :disabled="store.isProcessing"
            @click="store.reset"
          >
            <RotateCcw :size="16" /> Change PDF
          </button>
        </div>

        <div v-if="store.isLoading" class="rounded-md border border-line bg-sheet p-10">
          <Loader label="Reading PDF..." />
        </div>

        <div v-else class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section class="rounded-md border border-line bg-line/25">
            <div
              class="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-sheet px-3 py-2.5"
            >
              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors"
                  :class="
                    activeTool === 'redact'
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line text-ink/80 hover:border-ink'
                  "
                  @click="activeTool = 'redact'"
                >
                  <Square :size="14" class="fill-current" /> Redact
                </button>
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors"
                  :class="
                    activeTool === 'highlight'
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line text-ink/80 hover:border-ink'
                  "
                  @click="activeTool = 'highlight'"
                >
                  <Highlighter :size="15" /> Highlight
                </button>
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors"
                  :class="
                    activeTool === 'text'
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line text-ink/80 hover:border-ink'
                  "
                  @click="activeTool = 'text'"
                >
                  <Type :size="15" /> Text
                </button>

                <div v-if="activeTool === 'highlight'" class="ml-1 flex items-center gap-1.5">
                  <button
                    v-for="option in highlightColors"
                    :key="option.value"
                    type="button"
                    class="size-6 rounded-full border-2 transition"
                    :class="highlightColor === option.value ? 'border-ink' : 'border-line'"
                    :style="{ backgroundColor: option.value }"
                    :title="option.label"
                    @click="highlightColor = option.value"
                  />
                </div>
              </div>

              <div class="flex items-center gap-2 font-mono text-xs text-muted">
                <button
                  type="button"
                  class="rounded-md border border-line bg-sheet p-1.5 text-ink transition-colors hover:border-ink disabled:opacity-30"
                  :disabled="store.currentPage <= 1 || store.isRendering"
                  title="Previous page"
                  @click="store.goToPage(store.currentPage - 1)"
                >
                  <ChevronLeft :size="15" />
                </button>
                <span class="min-w-14 text-center">
                  {{ store.currentPage }} / {{ store.pageCount }}
                </span>
                <button
                  type="button"
                  class="rounded-md border border-line bg-sheet p-1.5 text-ink transition-colors hover:border-ink disabled:opacity-30"
                  :disabled="store.currentPage >= store.pageCount || store.isRendering"
                  title="Next page"
                  @click="store.goToPage(store.currentPage + 1)"
                >
                  <ChevronRight :size="15" />
                </button>
              </div>
            </div>

            <div
              v-if="activeTool === 'text'"
              class="flex flex-wrap items-center gap-2 border-b border-line bg-paper/70 px-3 py-2.5 text-sm"
            >
              <input
                v-model="textNote"
                type="text"
                placeholder="Type text note, then click anywhere on the page..."
                class="min-w-48 flex-1 rounded-md border border-line bg-sheet px-3 py-1.5 text-sm outline-none focus:border-ink"
              />
              <input
                v-model.number="textSize"
                type="number"
                min="8"
                max="42"
                class="w-16 rounded-md border border-line bg-sheet px-2 py-1.5 text-sm outline-none focus:border-ink"
                title="Font size (pt)"
              />
              <input
                v-model="textColor"
                type="color"
                class="size-8 cursor-pointer rounded border border-line bg-sheet p-0.5"
                title="Text color"
              />
            </div>
            <div
              v-else
              class="border-b border-line bg-paper/70 px-3 py-2 text-xs text-muted"
            >
              <template v-if="activeTool === 'redact'">
                Drag over sensitive text or images to draw a permanent blackout box.
              </template>
              <template v-else>Drag over text to place a translucent highlight box.</template>
            </div>

            <div class="flex justify-center p-4 sm:p-6">
              <div
                ref="stage"
                class="relative max-w-full select-none border border-line bg-white"
                :class="[
                  activeTool === 'text' ? 'cursor-text' : 'cursor-crosshair',
                  { 'opacity-60': store.isRendering },
                ]"
                @pointerdown="startDraw"
                @pointermove="updateDraw"
                @pointerup="finishDraw"
                @pointercancel="finishDraw"
              >
                <img
                  :src="store.pageImage"
                  :alt="`Page ${store.currentPage}`"
                  class="pointer-events-none block max-h-[760px] max-w-full"
                  draggable="false"
                />

                <div
                  v-for="item in store.pageAnnotations"
                  :key="item.id"
                  class="absolute cursor-move touch-none"
                  :class="
                    store.selectedId === item.id
                      ? 'ring-2 ring-accent ring-offset-1'
                      : 'hover:ring-1 hover:ring-ink/50'
                  "
                  :style="
                    item.type === 'text'
                      ? {
                          left: `${item.x * 100}%`,
                          top: `${item.y * 100}%`,
                          color: item.color,
                          fontSize: `${item.fontSize}px`,
                          lineHeight: 1.2,
                        }
                      : {
                          left: `${item.x * 100}%`,
                          top: `${item.y * 100}%`,
                          width: `${item.width * 100}%`,
                          height: `${item.height * 100}%`,
                          backgroundColor: item.type === 'redact' ? '#000000' : item.color,
                          opacity: item.type === 'redact' ? 1 : 0.4,
                        }
                  "
                  @pointerdown.stop="beginMove($event, item)"
                  @pointermove="updateMove"
                  @pointerup="endMove"
                  @pointercancel="endMove"
                >
                  <span v-if="item.type === 'text'" class="whitespace-nowrap font-medium">
                    {{ item.text }}
                  </span>
                  <button
                    v-if="store.selectedId === item.id"
                    type="button"
                    class="absolute -right-2.5 -top-2.5 grid size-5 place-items-center rounded-full bg-accent text-paper"
                    title="Remove item"
                    @pointerdown.stop
                    @click.stop="store.removeAnnotation(item.id)"
                  >
                    <X :size="12" />
                  </button>
                </div>

                <div
                  v-if="draftBox"
                  class="pointer-events-none absolute border border-dashed border-accent"
                  :style="{
                    left: `${draftBox.x * 100}%`,
                    top: `${draftBox.y * 100}%`,
                    width: `${draftBox.width * 100}%`,
                    height: `${draftBox.height * 100}%`,
                    backgroundColor: activeTool === 'redact' ? 'rgba(0,0,0,0.8)' : highlightColor,
                    opacity: activeTool === 'redact' ? 1 : 0.4,
                  }"
                />
              </div>
            </div>
          </section>

          <section class="space-y-5 self-start rounded-md border border-line bg-sheet p-5">
            <div
              v-if="store.redactedPageCount > 0"
              class="flex items-start gap-2.5 rounded-md border border-ink/20 bg-paper p-3 text-xs leading-5 text-ink/85"
            >
              <ShieldAlert :size="16" class="mt-0.5 shrink-0 text-accent" />
              <p>
                <strong>Permanent redaction active:</strong>
                {{ pluralize(store.redactedPageCount, 'page') }} will be flattened into images so
                hidden text cannot be copied or recovered.
              </p>
            </div>

            <div class="flex items-center justify-between">
              <p class="text-sm font-medium text-ink/80">
                Items ({{ store.annotations.length }})
              </p>
              <button
                v-if="store.pageAnnotations.length"
                type="button"
                class="inline-flex items-center gap-1 text-xs text-muted transition-colors hover:text-accent"
                @click="store.clearPage"
              >
                <Eraser :size="13" /> Clear page
              </button>
            </div>

            <ul
              v-if="store.annotations.length"
              class="max-h-64 divide-y divide-line overflow-y-auto border-y border-line text-sm"
            >
              <li
                v-for="item in store.annotations"
                :key="item.id"
                class="flex items-center justify-between gap-2 py-2"
              >
                <button
                  type="button"
                  class="truncate text-left text-xs text-ink/85 underline-offset-4 hover:underline"
                  @click="store.goToPage(item.page).then(() => (store.selectedId = item.id))"
                >
                  {{ itemLabel(item) }}
                </button>
                <button
                  type="button"
                  class="shrink-0 text-muted transition-colors hover:text-accent"
                  title="Remove"
                  @click="store.removeAnnotation(item.id)"
                >
                  <X :size="15" />
                </button>
              </li>
            </ul>
            <p v-else class="text-xs leading-5 text-muted">
              Drag on the page to draw a redaction or highlight box, or switch to Text to place a
              note.
            </p>

            <ProgressBar
              v-if="store.isProcessing"
              :value="store.progress"
              label="Applying changes..."
            />

            <div
              v-if="store.error"
              class="flex items-start gap-2 rounded-md border border-accent/30 bg-accent/5 p-3 text-sm text-accent"
              role="alert"
            >
              <AlertCircle :size="17" class="mt-0.5 shrink-0" />{{ store.error }}
            </div>

            <button
              type="button"
              :disabled="!store.canProcess"
              class="inline-flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-3 text-sm font-semibold text-paper transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
              @click="store.process"
            >
              <Download :size="18" />
              {{ store.isProcessing ? 'Processing...' : 'Download PDF' }}
            </button>
          </section>
        </div>
      </div>
    </template>
  </div>
</template>
