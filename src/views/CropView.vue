<script setup>
import { onUnmounted, ref } from 'vue'
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
  Sparkles,
} from '@lucide/vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import Loader from '@/components/shared/Loader.vue'
import { useCropStore } from '@/stores/useCropStore'
import { useReceiveHandoff } from '@/composables/useToolHandoff'
import { pluralize } from '@/utils/format'

const store = useCropStore()
useReceiveHandoff(store.addFile)

const sides = [
  { key: 'top', label: 'Top' },
  { key: 'bottom', label: 'Bottom' },
  { key: 'left', label: 'Left' },
  { key: 'right', label: 'Right' },
]
const presets = [0, 5, 10, 20]
const stage = ref(null)
let activeHandle = null

function beginDrag(event, edges) {
  if (!stage.value) return
  activeHandle = { edges, rect: stage.value.getBoundingClientRect() }
  event.currentTarget.setPointerCapture(event.pointerId)
}

function updateDrag(event) {
  if (!activeHandle) return
  const { edges, rect } = activeHandle
  if (edges.includes('top')) {
    store.setMarginFromFraction('top', (event.clientY - rect.top) / rect.height)
  }
  if (edges.includes('bottom')) {
    store.setMarginFromFraction('bottom', (rect.bottom - event.clientY) / rect.height)
  }
  if (edges.includes('left')) {
    store.setMarginFromFraction('left', (event.clientX - rect.left) / rect.width)
  }
  if (edges.includes('right')) {
    store.setMarginFromFraction('right', (rect.right - event.clientX) / rect.width)
  }
}

function endDrag() {
  activeHandle = null
}

onUnmounted(store.reset)
</script>

<template>
  <div :class="store.hasFile ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFile">
      <section class="mx-auto max-w-3xl">
        <h1 class="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          Crop PDF<span class="text-accent">.</span>
        </h1>
        <p class="mt-4 text-base leading-7 text-muted">
          Trim off page edges you do not need.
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
      <ToolSeoSection tool="crop" />
    </template>

    <template v-else>
      <div class="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <h1 class="font-display text-4xl leading-none">Crop PDF</h1>
            <p class="mt-2 truncate font-mono text-xs text-muted">
              {{ store.file.name }}<template v-if="store.pageCount">
                · {{ pluralize(store.pageCount, 'page') }}</template
              >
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
        <div v-else class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section class="flex min-h-[480px] flex-col rounded-md border border-line bg-line/25">
            <div
              class="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-sheet px-4 py-2.5"
            >
              <span class="font-mono text-xs text-muted">
                Drag edges or corners to adjust crop
              </span>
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

            <div class="flex flex-1 flex-col items-center justify-center gap-3 p-6">
              <div
                ref="stage"
                class="relative select-none border border-line bg-white"
                :class="{ 'opacity-65': store.isRendering }"
              >
                <img
                  :src="store.preview"
                  :alt="`Page ${store.currentPage} preview`"
                  class="block max-h-[700px] max-w-full"
                  draggable="false"
                />
                <div class="pointer-events-none absolute inset-0">
                  <div
                    class="absolute inset-x-0 top-0 bg-ink/45"
                    :style="{ height: `${store.marginPercent.top}%` }"
                  />
                  <div
                    class="absolute inset-x-0 bottom-0 bg-ink/45"
                    :style="{ height: `${store.marginPercent.bottom}%` }"
                  />
                  <div
                    class="absolute left-0 bg-ink/45"
                    :style="{
                      top: `${store.marginPercent.top}%`,
                      bottom: `${store.marginPercent.bottom}%`,
                      width: `${store.marginPercent.left}%`,
                    }"
                  />
                  <div
                    class="absolute right-0 bg-ink/45"
                    :style="{
                      top: `${store.marginPercent.top}%`,
                      bottom: `${store.marginPercent.bottom}%`,
                      width: `${store.marginPercent.right}%`,
                    }"
                  />
                </div>

                <div
                  class="pointer-events-none absolute border-2 border-dashed border-accent"
                  :style="{
                    top: `${store.marginPercent.top}%`,
                    bottom: `${store.marginPercent.bottom}%`,
                    left: `${store.marginPercent.left}%`,
                    right: `${store.marginPercent.right}%`,
                  }"
                >
                  <div
                    class="pointer-events-auto absolute -top-2 inset-x-3 h-4 cursor-ns-resize touch-none"
                    title="Drag top edge"
                    @pointerdown.prevent="beginDrag($event, ['top'])"
                    @pointermove="updateDrag"
                    @pointerup="endDrag"
                    @pointercancel="endDrag"
                  />
                  <div
                    class="pointer-events-auto absolute -bottom-2 inset-x-3 h-4 cursor-ns-resize touch-none"
                    title="Drag bottom edge"
                    @pointerdown.prevent="beginDrag($event, ['bottom'])"
                    @pointermove="updateDrag"
                    @pointerup="endDrag"
                    @pointercancel="endDrag"
                  />
                  <div
                    class="pointer-events-auto absolute -left-2 inset-y-3 w-4 cursor-ew-resize touch-none"
                    title="Drag left edge"
                    @pointerdown.prevent="beginDrag($event, ['left'])"
                    @pointermove="updateDrag"
                    @pointerup="endDrag"
                    @pointercancel="endDrag"
                  />
                  <div
                    class="pointer-events-auto absolute -right-2 inset-y-3 w-4 cursor-ew-resize touch-none"
                    title="Drag right edge"
                    @pointerdown.prevent="beginDrag($event, ['right'])"
                    @pointermove="updateDrag"
                    @pointerup="endDrag"
                    @pointercancel="endDrag"
                  />

                  <span
                    class="pointer-events-auto absolute -left-2 -top-2 size-3.5 cursor-nwse-resize touch-none rounded-xs border-2 border-accent bg-white"
                    title="Drag top-left corner"
                    @pointerdown.prevent="beginDrag($event, ['top', 'left'])"
                    @pointermove="updateDrag"
                    @pointerup="endDrag"
                    @pointercancel="endDrag"
                  />
                  <span
                    class="pointer-events-auto absolute -right-2 -top-2 size-3.5 cursor-nesw-resize touch-none rounded-xs border-2 border-accent bg-white"
                    title="Drag top-right corner"
                    @pointerdown.prevent="beginDrag($event, ['top', 'right'])"
                    @pointermove="updateDrag"
                    @pointerup="endDrag"
                    @pointercancel="endDrag"
                  />
                  <span
                    class="pointer-events-auto absolute -bottom-2 -left-2 size-3.5 cursor-nesw-resize touch-none rounded-xs border-2 border-accent bg-white"
                    title="Drag bottom-left corner"
                    @pointerdown.prevent="beginDrag($event, ['bottom', 'left'])"
                    @pointermove="updateDrag"
                    @pointerup="endDrag"
                    @pointercancel="endDrag"
                  />
                  <span
                    class="pointer-events-auto absolute -bottom-2 -right-2 size-3.5 cursor-nwse-resize touch-none rounded-xs border-2 border-accent bg-white"
                    title="Drag bottom-right corner"
                    @pointerdown.prevent="beginDrag($event, ['bottom', 'right'])"
                    @pointermove="updateDrag"
                    @pointerup="endDrag"
                    @pointercancel="endDrag"
                  />
                </div>
              </div>
              <p class="font-mono text-xs text-muted">
                Dark area will be removed · Page {{ store.currentPage }}
              </p>
            </div>
          </section>

          <section class="space-y-6 self-start rounded-md border border-line bg-sheet p-5 sm:p-6">
            <button
              type="button"
              :disabled="store.isAutoCropping || store.isRendering"
              class="inline-flex w-full items-center justify-center gap-2 rounded-md border border-ink bg-paper px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-ink hover:text-paper disabled:opacity-50"
              @click="store.autoCropWhitespace"
            >
              <Sparkles :size="16" />
              {{ store.isAutoCropping ? 'Detecting margins...' : 'Auto-crop whitespace' }}
            </button>

            <fieldset>
              <legend class="mb-2 text-sm font-medium text-ink/80">Margin on all sides</legend>
              <div class="grid grid-cols-4 gap-2">
                <button
                  v-for="preset in presets"
                  :key="preset"
                  type="button"
                  class="rounded-md border border-line px-2 py-2 font-mono text-xs text-ink/75 transition-colors hover:border-ink"
                  @click="store.setAllMargins(preset)"
                >
                  {{ preset }} mm
                </button>
              </div>
            </fieldset>

            <div class="grid grid-cols-2 gap-3">
              <label
                v-for="side in sides"
                :key="side.key"
                class="block text-sm font-medium text-ink/80"
              >
                {{ side.label }} <span class="font-normal text-muted">(mm)</span>
                <input
                  v-model.number="store.margins[side.key]"
                  type="number"
                  min="0"
                  step="0.5"
                  class="mt-1.5 w-full rounded-md border border-line bg-sheet px-3 py-2.5 text-sm outline-none focus:border-ink"
                />
              </label>
            </div>

            <label class="block text-sm font-medium text-ink/80">
              Pages <span class="font-normal text-muted">(blank = all)</span>
              <input
                v-model="store.pages"
                type="text"
                placeholder="e.g. 1-3, 5"
                class="mt-1.5 w-full rounded-md border border-line bg-sheet px-3 py-2.5 text-sm outline-none focus:border-ink"
              />
            </label>

            <p v-if="store.isTooLarge" class="text-xs text-amber-700">
              Margin is too large, almost the whole page will be cropped out.
            </p>
            <div
              v-if="store.error"
              class="flex items-start gap-2 rounded-md border border-accent/30 bg-accent/5 p-3 text-sm text-accent"
              role="alert"
            >
              <AlertCircle :size="17" class="mt-0.5 shrink-0" />{{ store.error }}
            </div>

            <button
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
