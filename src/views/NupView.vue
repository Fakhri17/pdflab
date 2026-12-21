<script setup>
import { onUnmounted } from 'vue'
import { AlertCircle, ChevronLeft, ChevronRight, Download, RotateCcw } from '@lucide/vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import Loader from '@/components/shared/Loader.vue'
import ProgressBar from '@/components/shared/ProgressBar.vue'
import { NUP_OPTIONS } from '@/composables/usePdfNup'
import { PAPER_SIZES } from '@/composables/usePdfResize'
import { useNupStore } from '@/stores/useNupStore'
import { useReceiveHandoff } from '@/composables/useToolHandoff'
import { pluralize } from '@/utils/format'

const store = useNupStore()
useReceiveHandoff(store.addFile)

const sizes = Object.entries(PAPER_SIZES)
const orientations = [
  { value: 'landscape', label: 'Landscape' },
  { value: 'portrait', label: 'Portrait' },
]

onUnmounted(store.reset)
</script>

<template>
  <div :class="store.hasFile ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFile">
      <section class="mx-auto max-w-3xl">
        <h1 class="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          N-Up Layout<span class="text-accent">.</span>
        </h1>
        <p class="mt-4 text-base leading-7 text-muted">
          Place 2, 4, or 6 PDF pages onto a single sheet for compact handouts and paper-saving
          prints.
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
      <ToolSeoSection tool="nup" />
    </template>

    <template v-else>
      <div class="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <h1 class="font-display text-4xl leading-none">N-Up Layout</h1>
            <p class="mt-2 truncate font-mono text-xs text-muted">
              {{ store.file.name }} · {{ pluralize(store.pageCount, 'page') }} →
              {{ pluralize(store.sheetCount, 'sheet') }}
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
          <Loader label="Preparing sheet preview..." />
        </div>

        <div v-else class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section class="flex min-h-[480px] flex-col rounded-md border border-line bg-line/25">
            <div
              class="flex items-center justify-between gap-3 border-b border-line bg-sheet px-4 py-2.5"
            >
              <span class="font-mono text-xs text-muted">
                Sheet preview<template v-if="store.isRenderingPreview"> · updating...</template>
              </span>
              <div class="flex items-center gap-2 font-mono text-xs text-muted">
                <button
                  type="button"
                  class="rounded-md border border-line bg-sheet p-1.5 text-ink transition-colors hover:border-ink disabled:opacity-30"
                  :disabled="store.currentSheet <= 1"
                  title="Previous sheet"
                  @click="store.goToSheet(store.currentSheet - 1)"
                >
                  <ChevronLeft :size="15" />
                </button>
                <span class="min-w-16 text-center">
                  Sheet {{ store.currentSheet }} / {{ store.sheetCount || 1 }}
                </span>
                <button
                  type="button"
                  class="rounded-md border border-line bg-sheet p-1.5 text-ink transition-colors hover:border-ink disabled:opacity-30"
                  :disabled="store.currentSheet >= store.sheetCount"
                  title="Next sheet"
                  @click="store.goToSheet(store.currentSheet + 1)"
                >
                  <ChevronRight :size="15" />
                </button>
              </div>
            </div>

            <div class="flex flex-1 flex-col items-center justify-center gap-3 p-6">
              <img
                v-if="store.preview"
                :src="store.preview"
                :alt="`Preview of sheet ${store.currentSheet}`"
                class="max-h-[680px] max-w-full border border-line bg-white object-contain transition-opacity"
                :class="{ 'opacity-65': store.isRenderingPreview }"
              />
              <p v-if="store.previewError" class="text-xs text-amber-700">
                {{ store.previewError }}
              </p>
            </div>
          </section>

          <section class="space-y-5 self-start rounded-md border border-line bg-sheet p-5 sm:p-6">
            <fieldset>
              <legend class="mb-2 text-sm font-medium text-ink/80">Pages per sheet</legend>
              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="item in NUP_OPTIONS"
                  :key="item.value"
                  type="button"
                  class="rounded-md border px-2 py-2.5 text-sm font-medium transition-colors"
                  :class="
                    store.options.pagesPerSheet === item.value
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line text-ink/75 hover:border-ink'
                  "
                  @click="store.options.pagesPerSheet = item.value"
                >
                  {{ item.label }}
                  <span class="block font-mono text-[10px] opacity-65">{{ item.hint }}</span>
                </button>
              </div>
            </fieldset>

            <fieldset>
              <legend class="mb-2 text-sm font-medium text-ink/80">Paper size</legend>
              <div class="grid grid-cols-4 gap-2">
                <button
                  v-for="[key, paper] in sizes"
                  :key="key"
                  type="button"
                  class="rounded-md border px-2 py-2 text-sm font-medium transition-colors"
                  :class="
                    store.options.size === key
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line text-ink/75 hover:border-ink'
                  "
                  @click="store.options.size = key"
                >
                  {{ paper.label }}
                </button>
              </div>
            </fieldset>

            <fieldset>
              <legend class="mb-2 text-sm font-medium text-ink/80">Sheet orientation</legend>
              <div class="grid grid-cols-2 gap-2">
                <button
                  v-for="item in orientations"
                  :key="item.value"
                  type="button"
                  class="rounded-md border px-3 py-2 text-sm font-medium transition-colors"
                  :class="
                    store.options.orientation === item.value
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line text-ink/75 hover:border-ink'
                  "
                  @click="store.options.orientation = item.value"
                >
                  {{ item.label }}
                </button>
              </div>
            </fieldset>

            <div class="grid grid-cols-2 gap-3">
              <label class="block text-sm font-medium text-ink/80">
                Outer margin <span class="font-normal text-muted">(mm)</span>
                <input
                  v-model.number="store.options.marginMm"
                  type="number"
                  min="0"
                  max="40"
                  class="mt-1.5 w-full rounded-md border border-line bg-sheet px-3 py-2 text-sm outline-none focus:border-ink"
                />
              </label>
              <label class="block text-sm font-medium text-ink/80">
                Page gap <span class="font-normal text-muted">(mm)</span>
                <input
                  v-model.number="store.options.gapMm"
                  type="number"
                  min="0"
                  max="30"
                  class="mt-1.5 w-full rounded-md border border-line bg-sheet px-3 py-2 text-sm outline-none focus:border-ink"
                />
              </label>
            </div>

            <label class="block text-sm font-medium text-ink/80">
              Page order
              <select
                v-model="store.options.order"
                class="mt-1.5 w-full rounded-md border border-line bg-sheet px-3 py-2.5 text-sm outline-none focus:border-ink"
              >
                <option value="row">Left to right, top to bottom</option>
                <option value="column">Top to bottom, left to right</option>
              </select>
            </label>

            <label class="flex cursor-pointer items-center gap-2.5 text-sm text-ink/80">
              <input v-model="store.options.border" type="checkbox" class="size-4 accent-ink" />
              Draw thin border around each page
            </label>

            <ProgressBar
              v-if="store.isProcessing"
              :value="store.progress"
              label="Building N-Up sheets..."
            />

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
