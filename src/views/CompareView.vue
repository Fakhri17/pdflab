<script setup>
import { onUnmounted, ref } from 'vue'
import {
  AlertCircle,
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Copy,
  Download,
  Eye,
  FileDiff,
  Layers,
  RotateCcw,
  ScanSearch,
  SlidersHorizontal,
} from '@lucide/vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import Loader from '@/components/shared/Loader.vue'
import { useCompareStore } from '@/stores/useCompareStore'
import { useReceiveHandoff } from '@/composables/useToolHandoff'
import { pluralize } from '@/utils/format'

const store = useCompareStore()
useReceiveHandoff((files) => store.setFile('A', files))

const modes = [
  { value: 'side-by-side', label: 'Side by side', icon: Columns2 },
  { value: 'overlay', label: 'Visual diff', icon: Layers },
  { value: 'text', label: 'Text diff', icon: FileDiff },
]
const visualStyle = ref('highlights')
const swipePosition = ref(50)
const blendOpacity = ref(50)
const showRevisedOnly = ref(true)
const swipeStage = ref(null)
let draggingSwipe = false

function updateSwipe(clientX) {
  if (!swipeStage.value) return
  const rect = swipeStage.value.getBoundingClientRect()
  const percent = ((clientX - rect.left) / rect.width) * 100
  swipePosition.value = Math.min(100, Math.max(0, percent))
}

function startSwipe(event) {
  draggingSwipe = true
  updateSwipe(event.clientX)
  event.currentTarget.setPointerCapture(event.pointerId)
}

function moveSwipe(event) {
  if (draggingSwipe) updateSwipe(event.clientX)
}

function endSwipe() {
  draggingSwipe = false
}

function flipBlend() {
  showRevisedOnly.value = !showRevisedOnly.value
  blendOpacity.value = showRevisedOnly.value ? 100 : 0
}

onUnmounted(() => {
  store.reset()
})
</script>

<template>
  <div
    :class="
      store.hasBothFiles ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'
    "
  >
    <template v-if="!store.hasBothFiles">
      <section class="mx-auto max-w-4xl">
        <h1 class="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          Compare PDF<span class="text-accent">.</span>
        </h1>
        <p class="mt-4 text-base leading-7 text-muted">
          Spot visual and text differences between two versions of a PDF side by side.
        </p>

        <div class="mt-10 grid gap-6 md:grid-cols-2">
          <div>
            <p class="mb-2 font-mono text-xs uppercase tracking-wider text-muted">
              Original (PDF A)
            </p>
            <div
              v-if="store.fileA"
              class="flex items-center justify-between gap-3 rounded-md border border-ink bg-sheet p-5"
            >
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-ink">{{ store.fileA.name }}</p>
                <p class="mt-1 font-mono text-xs text-muted">
                  {{ pluralize(store.pageCountA, 'page') }} · Ready
                </p>
              </div>
              <label
                class="shrink-0 cursor-pointer rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink/80 hover:border-ink"
              >
                Replace
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  class="hidden"
                  @change="store.setFile('A', $event.target.files)"
                />
              </label>
            </div>
            <UploadZone
              v-else
              :multiple="false"
              drop-label="Drop Original PDF"
              upload-label="Choose PDF A"
              @files="store.setFile('A', $event)"
            />
          </div>

          <div>
            <p class="mb-2 font-mono text-xs uppercase tracking-wider text-muted">
              Revised (PDF B)
            </p>
            <div
              v-if="store.fileB"
              class="flex items-center justify-between gap-3 rounded-md border border-ink bg-sheet p-5"
            >
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-ink">{{ store.fileB.name }}</p>
                <p class="mt-1 font-mono text-xs text-muted">
                  {{ pluralize(store.pageCountB, 'page') }} · Ready
                </p>
              </div>
              <label
                class="shrink-0 cursor-pointer rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink/80 hover:border-ink"
              >
                Replace
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  class="hidden"
                  @change="store.setFile('B', $event.target.files)"
                />
              </label>
            </div>
            <UploadZone
              v-else
              :multiple="false"
              drop-label="Drop Revised PDF"
              upload-label="Choose PDF B"
              @files="store.setFile('B', $event)"
            />
          </div>
        </div>

        <div v-if="store.isLoading" class="mt-6 rounded-md border border-line bg-sheet p-6">
          <Loader label="Loading PDF..." />
        </div>

        <div
          v-if="store.error"
          class="mt-4 flex items-start gap-3 rounded-md border border-accent/30 bg-accent/5 p-4 text-sm text-accent"
          role="alert"
        >
          <AlertCircle :size="19" class="mt-0.5 shrink-0" />
          <p>{{ store.error }}</p>
        </div>
      </section>
      <ToolSeoSection tool="compare" />
    </template>

    <template v-else>
      <div class="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <h1 class="font-display text-4xl leading-none">Compare PDF</h1>
            <p class="mt-2 truncate font-mono text-xs text-muted">
              A: {{ store.fileA.name }} ({{ pluralize(store.pageCountA, 'page') }}) · B:
              {{ store.fileB.name }} ({{ pluralize(store.pageCountB, 'page') }})
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button
              v-if="store.maxPages > 1"
              type="button"
              class="inline-flex items-center gap-1.5 rounded-md border border-line bg-sheet px-3 py-2 text-sm font-medium text-ink/80 transition-colors hover:border-ink disabled:opacity-50"
              :disabled="store.isScanning"
              @click="store.scanAllPages"
            >
              <ScanSearch :size="15" />
              {{
                store.isScanning
                  ? `Scanning ${store.scanProgress}%...`
                  : store.hasScanned
                    ? 'Rescan pages'
                    : 'Scan all pages'
              }}
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-md border border-line bg-sheet px-3 py-2 text-sm font-medium text-ink/80 transition-colors hover:border-ink"
              :disabled="store.isComparing"
              @click="store.swapFiles"
            >
              <ArrowLeftRight :size="15" /> Swap A / B
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-md border border-line bg-sheet px-3 py-2 text-sm font-medium text-ink/80 transition-colors hover:border-ink"
              @click="store.reset"
            >
              <RotateCcw :size="15" /> New comparison
            </button>
          </div>
        </div>

        <div
          v-if="store.isScanning || store.hasScanned"
          class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-sheet px-4 py-2.5 text-xs"
        >
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-mono text-muted">
              <template v-if="store.isScanning">
                Scanning {{ store.maxPages }} pages ({{ store.scanProgress }}%) ·
                {{ pluralize(store.changedPages.length, 'changed page') }} found so far
              </template>
              <template v-else-if="!store.changedPages.length">
                All {{ store.maxPages }} pages are identical.
              </template>
              <template v-else>
                {{ store.changedPages.length }} of {{ pluralize(store.maxPages, 'page') }} changed:
              </template>
            </span>

            <div v-if="store.changedPages.length" class="flex flex-wrap items-center gap-1">
              <button
                v-for="page in store.changedPages.slice(0, 16)"
                :key="page"
                type="button"
                class="rounded border px-2 py-0.5 font-mono text-[11px] transition-colors"
                :class="
                  store.currentPage === page
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line bg-paper text-ink hover:border-ink'
                "
                @click="store.goToPage(page)"
              >
                p.{{ page }}
              </button>
              <span v-if="store.changedPages.length > 16" class="font-mono text-[11px] text-muted">
                +{{ store.changedPages.length - 16 }} more
              </span>
            </div>
          </div>

          <div v-if="store.changedPages.length" class="flex items-center gap-1.5">
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-md border border-line bg-paper px-2.5 py-1 font-mono text-[11px] text-ink transition-colors hover:border-ink disabled:opacity-35"
              :disabled="!store.prevChangedPage || store.isComparing"
              @click="store.goToPage(store.prevChangedPage)"
            >
              <ChevronLeft :size="13" /> Prev change
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-md border border-line bg-paper px-2.5 py-1 font-mono text-[11px] text-ink transition-colors hover:border-ink disabled:opacity-35"
              :disabled="!store.nextChangedPage || store.isComparing"
              @click="store.goToPage(store.nextChangedPage)"
            >
              Next change <ChevronRight :size="13" />
            </button>
          </div>
        </div>

        <div
          class="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-sheet px-4 py-3"
        >
          <div class="flex flex-wrap items-center gap-2">
            <button
              v-for="item in modes"
              :key="item.value"
              type="button"
              class="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors"
              :class="
                store.mode === item.value
                  ? 'border-ink bg-ink text-paper'
                  : 'border-line text-ink/80 hover:border-ink'
              "
              @click="store.mode = item.value"
            >
              <component :is="item.icon" :size="15" />
              {{ item.label }}
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-3">
            <span
              class="rounded-full px-3 py-1 font-mono text-xs font-medium"
              :class="
                store.diffPercent === 0 && !store.addedCount && !store.removedCount
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-accent/10 text-accent'
              "
            >
              <template v-if="store.diffPercent === 0 && !store.addedCount && !store.removedCount">
                Page {{ store.currentPage }} identical
              </template>
              <template v-else>
                {{ store.diffPercent }}% visual diff · +{{ store.addedCount }} / -{{
                  store.removedCount
                }}
                lines
              </template>
            </span>

            <div class="flex items-center gap-2 font-mono text-xs text-muted">
              <button
                type="button"
                class="rounded-md border border-line bg-sheet p-1.5 text-ink transition-colors hover:border-ink disabled:opacity-30"
                :disabled="store.currentPage <= 1 || store.isComparing"
                title="Previous page"
                @click="store.goToPage(store.currentPage - 1)"
              >
                <ChevronLeft :size="15" />
              </button>
              <span class="min-w-14 text-center">
                {{ store.currentPage }} / {{ store.maxPages }}
              </span>
              <button
                type="button"
                class="rounded-md border border-line bg-sheet p-1.5 text-ink transition-colors hover:border-ink disabled:opacity-30"
                :disabled="store.currentPage >= store.maxPages || store.isComparing"
                title="Next page"
                @click="store.goToPage(store.currentPage + 1)"
              >
                <ChevronRight :size="15" />
              </button>
            </div>
          </div>
        </div>

        <div
          v-if="store.error"
          class="mb-5 flex items-start gap-2 rounded-md border border-accent/30 bg-accent/5 p-3 text-sm text-accent"
          role="alert"
        >
          <AlertCircle :size="17" class="mt-0.5 shrink-0" />{{ store.error }}
        </div>

        <div
          v-if="store.mode === 'side-by-side'"
          class="grid gap-4 md:grid-cols-2"
          :class="{ 'opacity-65': store.isComparing }"
        >
          <section class="rounded-md border border-line bg-line/25 p-4">
            <p class="mb-3 truncate font-mono text-xs text-muted">
              A · {{ store.fileA.name }} (Page {{ store.currentPage }})
            </p>
            <div class="flex min-h-[420px] items-center justify-center">
              <img
                v-if="store.imageA"
                :src="store.imageA"
                :alt="`Original page ${store.currentPage}`"
                class="max-h-[760px] max-w-full border border-line bg-white object-contain"
              />
              <p v-else class="text-sm text-muted">No page {{ store.currentPage }} in PDF A.</p>
            </div>
          </section>

          <section class="rounded-md border border-line bg-line/25 p-4">
            <p class="mb-3 truncate font-mono text-xs text-muted">
              B · {{ store.fileB.name }} (Page {{ store.currentPage }})
            </p>
            <div class="flex min-h-[420px] items-center justify-center">
              <img
                v-if="store.imageB"
                :src="store.imageB"
                :alt="`Revised page ${store.currentPage}`"
                class="max-h-[760px] max-w-full border border-line bg-white object-contain"
              />
              <p v-else class="text-sm text-muted">No page {{ store.currentPage }} in PDF B.</p>
            </div>
          </section>
        </div>

        <section
          v-else-if="store.mode === 'overlay'"
          class="flex flex-col items-center gap-4 rounded-md border border-line bg-line/25 p-5 sm:p-6"
          :class="{ 'opacity-65': store.isComparing }"
        >
          <div
            class="flex w-full max-w-4xl flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-sheet px-3.5 py-2.5"
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors"
                :class="
                  visualStyle === 'highlights'
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line text-ink/80 hover:border-ink'
                "
                @click="visualStyle = 'highlights'"
              >
                <Layers :size="13" /> Highlighted boxes
              </button>
              <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors"
                :class="
                  visualStyle === 'swipe'
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line text-ink/80 hover:border-ink'
                "
                @click="visualStyle = 'swipe'"
              >
                <SlidersHorizontal :size="13" /> Swipe A / B
              </button>
              <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors"
                :class="
                  visualStyle === 'blend'
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line text-ink/80 hover:border-ink'
                "
                @click="visualStyle = 'blend'"
              >
                <Eye :size="13" /> Blend / Flip
              </button>
            </div>

            <div
              v-if="visualStyle === 'highlights'"
              class="flex flex-wrap items-center gap-3 font-mono text-[11px] text-muted"
            >
              <span class="inline-flex items-center gap-1.5">
                <span class="size-2.5 rounded-xs border border-[#d22e18] bg-[#d22e18]/25" /> Removed (A)
              </span>
              <span class="inline-flex items-center gap-1.5">
                <span class="size-2.5 rounded-xs border border-[#10844a] bg-[#10844a]/25" /> Added (B)
              </span>
              <span class="inline-flex items-center gap-1.5">
                <span class="size-2.5 rounded-xs border border-[#d97706] bg-[#eab308]/25" /> Changed
              </span>
              <span v-if="store.regionCount" class="text-ink">
                · {{ pluralize(store.regionCount, 'area') }}
              </span>
              <button
                v-if="store.diffBlob"
                type="button"
                class="inline-flex items-center gap-1 rounded-md border border-line bg-paper px-2.5 py-1 text-[11px] font-medium text-ink transition-colors hover:border-ink"
                @click="store.downloadVisualDiff"
              >
                <Download :size="12" /> Download PNG
              </button>
            </div>

            <div
              v-else-if="visualStyle === 'swipe'"
              class="font-mono text-[11px] text-muted"
            >
              Drag handle left/right · Left = Original (A), Right = Revised (B)
            </div>

            <div v-else class="flex flex-wrap items-center gap-3">
              <label class="flex items-center gap-2 font-mono text-[11px] text-muted">
                A
                <input
                  v-model.number="blendOpacity"
                  type="range"
                  min="0"
                  max="100"
                  class="w-28 accent-ink"
                />
                B ({{ blendOpacity }}%)
              </label>
              <button
                type="button"
                class="rounded-md border border-line bg-paper px-2.5 py-1 font-mono text-[11px] font-medium text-ink transition-colors hover:border-ink"
                @click="flipBlend"
              >
                Flip to {{ blendOpacity >= 50 ? 'Original (A)' : 'Revised (B)' }}
              </button>
            </div>
          </div>

          <p
            v-if="store.sizeMismatch && visualStyle !== 'highlights'"
            class="rounded-full border border-line bg-sheet px-3 py-1 font-mono text-[11px] text-muted"
          >
            Page dimensions differ — aligned to top-left on matching canvas.
          </p>

          <template v-if="visualStyle === 'highlights'">
            <p
              v-if="store.diffPercent === 0"
              class="rounded-full bg-emerald-50 px-3 py-1 font-mono text-xs text-emerald-700"
            >
              No visual differences detected on Page {{ store.currentPage }}.
            </p>
            <img
              v-if="store.diffUrl"
              :src="store.diffUrl"
              :alt="`Visual difference on page ${store.currentPage}`"
              class="max-h-[780px] max-w-full border border-line bg-white object-contain shadow-xs"
            />
          </template>

          <div
            v-else-if="visualStyle === 'swipe'"
            ref="swipeStage"
            class="relative max-w-full cursor-ew-resize select-none overflow-hidden border border-line bg-white touch-none shadow-xs"
            @pointerdown="startSwipe"
            @pointermove="moveSwipe"
            @pointerup="endSwipe"
            @pointercancel="endSwipe"
          >
            <img
              v-if="store.alignedImageB || store.alignedImageA"
              :src="store.alignedImageB || store.alignedImageA"
              :alt="`Revised page ${store.currentPage}`"
              class="pointer-events-none block max-h-[780px] max-w-full"
              draggable="false"
            />
            <img
              v-if="store.alignedImageA"
              :src="store.alignedImageA"
              :alt="`Original page ${store.currentPage}`"
              class="pointer-events-none absolute inset-0 h-full w-full object-contain"
              :style="{ clipPath: `inset(0 ${100 - swipePosition}% 0 0)` }"
              draggable="false"
            />
            <span
              class="pointer-events-none absolute left-3 top-3 rounded bg-ink/85 px-2 py-0.5 font-mono text-[11px] text-paper"
            >
              Original (A)
            </span>
            <span
              class="pointer-events-none absolute right-3 top-3 rounded bg-accent/90 px-2 py-0.5 font-mono text-[11px] text-paper"
            >
              Revised (B)
            </span>
            <div
              class="pointer-events-none absolute inset-y-0 w-0.5 bg-accent"
              :style="{ left: `${swipePosition}%` }"
            >
              <span
                class="absolute left-1/2 top-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-accent bg-sheet text-accent shadow"
              >
                <ArrowLeftRight :size="14" />
              </span>
            </div>
          </div>

          <div
            v-else
            class="relative max-w-full overflow-hidden border border-line bg-white shadow-xs"
          >
            <img
              v-if="store.alignedImageA || store.alignedImageB"
              :src="store.alignedImageA || store.alignedImageB"
              :alt="`Original page ${store.currentPage}`"
              class="block max-h-[780px] max-w-full"
              draggable="false"
            />
            <img
              v-if="store.alignedImageB"
              :src="store.alignedImageB"
              :alt="`Revised page ${store.currentPage}`"
              class="absolute inset-0 h-full w-full object-contain transition-opacity duration-150"
              :style="{ opacity: blendOpacity / 100 }"
              draggable="false"
            />
          </div>
        </section>

        <section
          v-else
          class="overflow-hidden rounded-md border border-line bg-sheet"
          :class="{ 'opacity-65': store.isComparing }"
        >
          <div v-if="!store.textDiff.length" class="p-8 text-center text-sm text-muted">
            No extractable text on page {{ store.currentPage }}. Try Visual diff mode instead.
          </div>
          <template v-else>
            <div
              class="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper/60 px-4 py-2"
            >
              <span class="font-mono text-xs text-muted">
                Page {{ store.currentPage }} · +{{ store.addedCount }} added / -{{
                  store.removedCount
                }}
                removed
              </span>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-md border border-line bg-sheet px-2.5 py-1 text-xs font-medium text-ink/80 transition-colors hover:border-ink"
                  @click="store.copyTextDiff"
                >
                  <Check v-if="store.copiedDiff" :size="13" class="text-emerald-700" />
                  <Copy v-else :size="13" />
                  {{ store.copiedDiff ? 'Copied' : 'Copy diff' }}
                </button>
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-md border border-line bg-sheet px-2.5 py-1 text-xs font-medium text-ink/80 transition-colors hover:border-ink"
                  @click="store.downloadTextDiff"
                >
                  <Download :size="13" /> Download .txt
                </button>
              </div>
            </div>
            <div class="max-h-[72vh] overflow-auto font-mono text-xs leading-6">
              <div
                v-for="(row, index) in store.textDiff"
                :key="index"
                class="flex gap-3 border-b border-line/40 px-4 py-1 whitespace-pre-wrap"
                :class="
                  row.type === 'removed'
                    ? 'bg-accent/10 text-accent'
                    : row.type === 'added'
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'text-ink/80'
                "
              >
                <span class="w-4 shrink-0 select-none font-semibold">
                  {{ row.type === 'removed' ? '−' : row.type === 'added' ? '+' : ' ' }}
                </span>
                <span class="min-w-0 flex-1 break-words">{{ row.line || ' ' }}</span>
              </div>
            </div>
          </template>
        </section>
      </div>
    </template>
  </div>
</template>
