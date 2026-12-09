<script setup>
import { onUnmounted, ref } from 'vue'
import {
  AlertCircle,
  Bookmark,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  CopyPlus,
  Download,
  ImageUp,
  PenLine,
  RotateCcw,
  Type,
  X,
} from '@lucide/vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import Loader from '@/components/shared/Loader.vue'
import SignaturePad from '@/features/sign/components/SignaturePad.vue'
import {
  SIGNATURE_FONTS,
  renderTextSignature,
} from '@/features/sign/utils/signatureRender'
import { useSignStore } from '@/stores/useSignStore'
import { useReceiveHandoff } from '@/composables/useToolHandoff'

const store = useSignStore()
useReceiveHandoff(store.addFile)

const colors = [
  { value: '#161513', label: 'Black' },
  { value: '#1f3a93', label: 'Blue' },
]
const color = ref(colors[0].value)
const mode = ref('draw')
const hasStrokes = ref(false)
const typedText = ref('')
const typedFont = ref(SIGNATURE_FONTS[0].key)
const applyPagesInput = ref('')
const feedbackMessage = ref('')
const pad = ref(null)
const stage = ref(null)
let gesture = null
let feedbackTimer = null

function notify(message) {
  feedbackMessage.value = message
  if (feedbackTimer) window.clearTimeout(feedbackTimer)
  feedbackTimer = window.setTimeout(() => {
    feedbackMessage.value = ''
  }, 2400)
}

async function finishDrawing() {
  const result = await pad.value?.finish()
  if (result) store.addSignature(result.source, result.rect)
  mode.value = 'place'
}

function cancelDrawing() {
  pad.value?.clear()
  mode.value = 'place'
}

function startDrawing() {
  store.selectedId = null
  mode.value = 'draw'
}

async function openTypeMode() {
  if (mode.value === 'draw' && hasStrokes.value) await finishDrawing()
  store.selectedId = null
  mode.value = 'type'
}

async function placeTypedSignature() {
  const rendered = await renderTextSignature(typedText.value, {
    fontKey: typedFont.value,
    color: color.value,
  })
  if (!rendered) return
  store.addSignature(rendered)
  typedText.value = ''
  mode.value = 'place'
}

async function placeTodayDate() {
  if (mode.value === 'draw' && hasStrokes.value) await finishDrawing()
  const formatted = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
  const rendered = await renderTextSignature(formatted, {
    fontKey: 'sans',
    color: color.value,
  })
  if (!rendered) return
  store.addSignature(rendered, { x: 0.35, y: 0.45, width: 0.2 })
  mode.value = 'place'
}

async function changePage(pageNumber) {
  if (mode.value === 'draw' && hasStrokes.value) await finishDrawing()
  await store.goToPage(pageNumber)
}

async function handleImage(event) {
  const candidate = event.target.files?.[0]
  event.target.value = ''
  if (!candidate) return
  if (!/^image\/(png|jpeg)$/.test(candidate.type)) {
    store.error = 'Use a PNG or JPG image.'
    return
  }
  if (mode.value === 'draw' && hasStrokes.value) await finishDrawing()
  const url = URL.createObjectURL(candidate)
  const image = new Image()
  image.onload = () => {
    store.addSignature({
      blob: candidate,
      type: candidate.type === 'image/png' ? 'png' : 'jpg',
      width: image.naturalWidth,
      height: image.naturalHeight,
    })
    mode.value = 'place'
    URL.revokeObjectURL(url)
  }
  image.onerror = () => {
    store.error = 'Could not read the image.'
    URL.revokeObjectURL(url)
  }
  image.src = url
}

function beginGesture(event, placement, type) {
  store.selectedId = placement.id
  const box = event.currentTarget.closest('[data-placement]').getBoundingClientRect()
  gesture = {
    type,
    id: placement.id,
    rect: stage.value.getBoundingClientRect(),
    startX: event.clientX,
    startWidth: placement.width,
    offsetX: event.clientX - box.left,
    offsetY: event.clientY - box.top,
  }
  event.currentTarget.setPointerCapture(event.pointerId)
}

function updateGesture(event) {
  if (!gesture) return
  const { rect } = gesture
  if (gesture.type === 'resize') {
    store.updatePlacement(gesture.id, {
      width: gesture.startWidth + (event.clientX - gesture.startX) / rect.width,
    })
  } else {
    store.updatePlacement(gesture.id, {
      x: (event.clientX - gesture.offsetX - rect.left) / rect.width,
      y: (event.clientY - gesture.offsetY - rect.top) / rect.height,
    })
  }
}

function endGesture() {
  gesture = null
}

async function saveCurrentSignature() {
  await store.saveSelectedSignature()
  notify('Saved to this browser for future PDFs.')
}

function applyToPages(rangeValue) {
  const added = store.applySelectedToPages(rangeValue)
  if (added > 0) notify(`Placed on ${added} more ${added === 1 ? 'page' : 'pages'}.`)
}

async function download() {
  if (mode.value === 'draw' && hasStrokes.value) await finishDrawing()
  mode.value = 'place'
  await store.process()
}

function resizeBy(step) {
  if (store.selected) store.updatePlacement(store.selectedId, { width: store.selected.width + step })
}

onUnmounted(() => {
  if (feedbackTimer) window.clearTimeout(feedbackTimer)
  store.reset()
})
</script>

<template>
  <div :class="store.hasFile ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFile">
      <section class="mx-auto max-w-3xl">
        <h1 class="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          Sign PDF<span class="text-accent">.</span>
        </h1>
        <p class="mt-4 text-base leading-7 text-muted">
          Sign right on your PDF pages, then download.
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
      <ToolSeoSection tool="sign" />
    </template>

    <template v-else>
      <div class="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <h1 class="font-display text-4xl leading-none">Sign PDF</h1>
            <p class="mt-2 truncate font-mono text-xs text-muted">{{ store.file.name }}</p>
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
                    mode === 'draw'
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line text-ink/80 hover:border-ink'
                  "
                  @click="startDrawing"
                >
                  <PenLine :size="15" /> Draw
                </button>
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors"
                  :class="
                    mode === 'type'
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line text-ink/80 hover:border-ink'
                  "
                  @click="openTypeMode"
                >
                  <Type :size="15" /> Type
                </button>
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-sm font-medium text-ink/80 transition-colors hover:border-ink"
                  title="Stamp today's date"
                  @click="placeTodayDate"
                >
                  <Calendar :size="15" /> Date
                </button>
                <label
                  class="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-sm font-medium text-ink/80 transition-colors hover:border-ink"
                >
                  <ImageUp :size="15" /> Upload
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    class="hidden"
                    @change="handleImage"
                  />
                </label>
                <div class="ml-1 flex items-center gap-1.5">
                  <button
                    v-for="option in colors"
                    :key="option.value"
                    type="button"
                    class="size-6 rounded-full border-2 transition"
                    :class="color === option.value ? 'border-accent' : 'border-transparent'"
                    :style="{ backgroundColor: option.value }"
                    :title="option.label"
                    :aria-label="`${option.label} color`"
                    @click="color = option.value"
                  />
                </div>
              </div>

              <div class="flex items-center gap-2 font-mono text-xs text-muted">
                <button
                  type="button"
                  class="rounded-md border border-line bg-sheet p-1.5 text-ink transition-colors hover:border-ink disabled:opacity-30"
                  :disabled="store.currentPage <= 1 || store.isRendering"
                  title="Previous page"
                  @click="changePage(store.currentPage - 1)"
                >
                  <ChevronLeft :size="16" />
                </button>
                <span class="min-w-16 text-center">
                  {{ store.currentPage }} / {{ store.pageCount }}
                </span>
                <button
                  type="button"
                  class="rounded-md border border-line bg-sheet p-1.5 text-ink transition-colors hover:border-ink disabled:opacity-30"
                  :disabled="store.currentPage >= store.pageCount || store.isRendering"
                  title="Next page"
                  @click="changePage(store.currentPage + 1)"
                >
                  <ChevronRight :size="16" />
                </button>
              </div>
            </div>

            <div
              v-if="mode === 'draw'"
              class="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper/60 px-3 py-2 text-sm"
            >
              <span class="text-ink/80">Draw your signature right on the page.</span>
              <div class="flex gap-2">
                <button
                  type="button"
                  class="rounded-md border border-line bg-sheet px-3 py-1.5 text-ink/80 transition-colors hover:border-ink"
                  @click="hasStrokes ? pad.clear() : cancelDrawing()"
                >
                  {{ hasStrokes ? 'Clear' : 'Cancel' }}
                </button>
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-md bg-ink px-3 py-1.5 font-medium text-paper transition-colors hover:bg-accent disabled:opacity-40"
                  :disabled="!hasStrokes"
                  @click="finishDrawing"
                >
                  <Check :size="15" /> Done
                </button>
              </div>
            </div>

            <div
              v-else-if="mode === 'type'"
              class="space-y-3 border-b border-line bg-paper/60 px-3 py-3 text-sm"
            >
              <div class="flex flex-wrap items-center gap-2">
                <input
                  v-model="typedText"
                  type="text"
                  placeholder="Type your name or text..."
                  class="min-w-48 flex-1 rounded-md border border-line bg-sheet px-3 py-2 text-sm outline-none focus:border-ink"
                  @keydown.enter.prevent="placeTypedSignature"
                />
                <div class="flex items-center gap-1">
                  <button
                    v-for="font in SIGNATURE_FONTS"
                    :key="font.key"
                    type="button"
                    class="rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors"
                    :class="
                      typedFont === font.key
                        ? 'border-ink bg-ink text-paper'
                        : 'border-line bg-sheet text-ink/80 hover:border-ink'
                    "
                    @click="typedFont = font.key"
                  >
                    {{ font.label }}
                  </button>
                </div>
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-md bg-ink px-3 py-2 font-medium text-paper transition-colors hover:bg-accent disabled:opacity-40"
                  :disabled="!typedText.trim()"
                  @click="placeTypedSignature"
                >
                  <Check :size="15" /> Place
                </button>
              </div>
            </div>

            <div class="flex justify-center p-4 sm:p-6">
              <div
                ref="stage"
                class="relative max-w-full select-none border border-line bg-white"
                :class="{ 'opacity-60': store.isRendering }"
              >
                <img
                  :src="store.pageImage"
                  :alt="`Page ${store.currentPage}`"
                  class="block max-h-[760px] max-w-full"
                  draggable="false"
                  @pointerdown="store.selectedId = null"
                />
                <div
                  v-for="placement in store.pagePlacements"
                  :key="placement.id"
                  data-placement
                  class="absolute cursor-move touch-none outline-offset-2"
                  :class="
                    store.selectedId === placement.id
                      ? 'outline-2 outline-dashed outline-accent'
                      : 'hover:outline-1 hover:outline-dashed hover:outline-ink/40'
                  "
                  :style="{
                    left: `${placement.x * 100}%`,
                    top: `${placement.y * 100}%`,
                    width: `${placement.width * 100}%`,
                  }"
                  @pointerdown.stop="beginGesture($event, placement, 'move')"
                  @pointermove="updateGesture"
                  @pointerup="endGesture"
                  @pointercancel="endGesture"
                >
                  <img
                    :src="placement.image.url"
                    alt="Signature"
                    class="pointer-events-none block w-full"
                    draggable="false"
                  />
                  <template v-if="store.selectedId === placement.id">
                    <button
                      type="button"
                      class="absolute -right-3 -top-3 grid size-6 place-items-center rounded-full bg-accent text-paper"
                      title="Remove this signature"
                      @pointerdown.stop
                      @click.stop="store.removePlacement(placement.id)"
                    >
                      <X :size="14" />
                    </button>
                    <span
                      class="absolute -bottom-2 -right-2 size-4 cursor-nwse-resize touch-none rounded-sm border-2 border-accent bg-white"
                      title="Drag to resize"
                      @pointerdown.stop="beginGesture($event, placement, 'resize')"
                    />
                  </template>
                </div>
                <SignaturePad
                  v-if="mode === 'draw'"
                  ref="pad"
                  :key="store.currentPage"
                  :color="color"
                  @change="hasStrokes = $event"
                />
              </div>
            </div>
          </section>

          <section class="space-y-5 self-start rounded-md border border-line bg-sheet p-5">
            <div v-if="store.selected" class="space-y-4">
              <div class="space-y-2">
                <p class="text-sm font-medium text-ink/80">Size</p>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    class="grid size-8 place-items-center rounded-md border border-line text-ink transition-colors hover:border-ink"
                    title="Smaller"
                    @click="resizeBy(-0.03)"
                  >
                    −
                  </button>
                  <input
                    type="range"
                    min="4"
                    max="90"
                    :value="Math.round(store.selected.width * 100)"
                    class="w-full accent-ink"
                    aria-label="Signature size"
                    @input="
                      store.updatePlacement(store.selectedId, { width: $event.target.value / 100 })
                    "
                  />
                  <button
                    type="button"
                    class="grid size-8 place-items-center rounded-md border border-line text-ink transition-colors hover:border-ink"
                    title="Larger"
                    @click="resizeBy(0.03)"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                type="button"
                class="inline-flex w-full items-center justify-center gap-2 rounded-md border border-line px-3 py-2 text-xs font-medium text-ink/80 transition-colors hover:border-ink hover:text-ink"
                @click="saveCurrentSignature"
              >
                <Bookmark :size="14" /> Save signature for reuse
              </button>

              <div v-if="store.pageCount > 1" class="space-y-2 border-t border-line pt-4">
                <p class="text-xs font-medium text-ink/80">Repeat on other pages</p>
                <button
                  type="button"
                  class="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-line bg-paper px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-ink"
                  @click="applyToPages('')"
                >
                  <CopyPlus :size="14" /> Apply to all {{ store.pageCount }} pages
                </button>
                <div class="flex gap-2">
                  <input
                    v-model="applyPagesInput"
                    type="text"
                    placeholder="e.g. 1-3, 5"
                    class="min-w-0 flex-1 rounded-md border border-line bg-sheet px-2.5 py-1.5 text-xs outline-none focus:border-ink"
                  />
                  <button
                    type="button"
                    class="rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink/80 transition-colors hover:border-ink hover:text-ink disabled:opacity-40"
                    :disabled="!applyPagesInput.trim()"
                    @click="applyToPages(applyPagesInput)"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>

            <div v-if="store.savedSignatures.length" class="space-y-2 border-t border-line pt-4">
              <p class="text-xs font-medium text-muted">Saved signatures</p>
              <div class="grid grid-cols-2 gap-2">
                <div
                  v-for="saved in store.savedSignatures"
                  :key="saved.id"
                  class="group relative rounded-md border border-line bg-white p-1.5 transition-colors hover:border-ink"
                >
                  <button
                    type="button"
                    class="flex h-10 w-full items-center justify-center"
                    title="Place saved signature on current page"
                    @click="store.placeSavedSignature(saved).then(() => (mode = 'place'))"
                  >
                    <img
                      :src="saved.dataUrl"
                      alt="Saved signature"
                      class="max-h-full max-w-full object-contain"
                    />
                  </button>
                  <button
                    type="button"
                    class="absolute -right-1.5 -top-1.5 hidden size-5 place-items-center rounded-full bg-ink text-paper group-hover:grid"
                    title="Delete saved signature"
                    @click.stop="store.removeSavedSignature(saved.id)"
                  >
                    <X :size="11" />
                  </button>
                </div>
              </div>
            </div>

            <button
              v-if="store.lastSignature && mode !== 'draw'"
              type="button"
              class="flex w-full items-center gap-3 rounded-md border border-line p-2 text-left text-sm text-ink/80 transition-colors hover:border-ink"
              @click="store.placeLastSignature"
            >
              <img
                :src="store.lastSignature.url"
                alt=""
                class="h-10 w-20 shrink-0 rounded-sm bg-white object-contain p-1"
              />
              Place again on page {{ store.currentPage }}
            </button>

            <p v-if="feedbackMessage" class="text-xs font-medium text-emerald-700">
              {{ feedbackMessage }}
            </p>

            <ul
              v-if="store.placements.length"
              class="max-h-44 divide-y divide-line overflow-y-auto border-y border-line text-sm"
            >
              <li
                v-for="placement in store.placements"
                :key="placement.id"
                class="flex items-center justify-between py-2"
              >
                <button
                  type="button"
                  class="text-ink/80 underline-offset-4 hover:underline"
                  @click="
                    changePage(placement.page).then(() => {
                      mode = 'place'
                      store.selectedId = placement.id
                    })
                  "
                >
                  Signature · page {{ placement.page }}
                </button>
                <button
                  type="button"
                  class="text-muted transition-colors hover:text-accent"
                  title="Remove"
                  @click="store.removePlacement(placement.id)"
                >
                  <X :size="16" />
                </button>
              </li>
            </ul>
            <p v-else class="text-sm text-muted">No signatures on this PDF yet.</p>

            <div
              v-if="store.error"
              class="flex items-start gap-2 rounded-md border border-accent/30 bg-accent/5 p-3 text-sm text-accent"
              role="alert"
            >
              <AlertCircle :size="17" class="mt-0.5 shrink-0" />{{ store.error }}
            </div>

            <button
              type="button"
              :disabled="!(store.canProcess || (mode === 'draw' && hasStrokes)) || store.isProcessing"
              class="inline-flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-3 text-sm font-semibold text-paper transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
              @click="download"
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
