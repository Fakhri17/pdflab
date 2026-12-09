<script setup>
import { onUnmounted } from 'vue'
import { AlertCircle, ChevronLeft, ChevronRight, Download, RotateCcw } from '@lucide/vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import Loader from '@/components/shared/Loader.vue'
import ProgressBar from '@/components/shared/ProgressBar.vue'
import { usePdfToImageStore } from '@/stores/usePdfToImageStore'
import { useReceiveHandoff } from '@/composables/useToolHandoff'
import { pluralize } from '@/utils/format'

const store = usePdfToImageStore()
useReceiveHandoff(store.addFile)

const formats = [
  { value: 'jpg', label: 'JPG' },
  { value: 'png', label: 'PNG' },
  { value: 'webp', label: 'WebP' },
]
const qualities = [
  { value: 72, label: 'Low', hint: '72 dpi' },
  { value: 150, label: 'Medium', hint: '150 dpi' },
  { value: 300, label: 'High', hint: '300 dpi' },
]

onUnmounted(store.reset)
</script>

<template>
  <div :class="store.hasFile ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFile">
      <section class="mx-auto max-w-3xl">
        <h1 class="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          PDF to Image<span class="text-accent">.</span>
        </h1>
        <p class="mt-4 text-base leading-7 text-muted">
          Save each PDF page as a JPG, PNG, or WebP image.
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
      <ToolSeoSection tool="pdf-to-image" />
    </template>

    <template v-else>
      <div class="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <h1 class="font-display text-4xl leading-none">PDF to Image</h1>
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
          <section class="flex min-h-[420px] flex-col rounded-md border border-line bg-line/25">
            <div
              class="flex items-center justify-between gap-3 border-b border-line bg-sheet px-4 py-2.5"
            >
              <span class="font-mono text-xs text-muted">Page preview</span>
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
              <img
                v-if="store.preview"
                :src="store.preview"
                :alt="`Page ${store.currentPage} preview`"
                class="max-h-[560px] max-w-full border border-line bg-white object-contain transition-opacity"
                :class="{ 'opacity-65': store.isRendering }"
              />
              <p class="font-mono text-xs text-muted">Page {{ store.currentPage }}</p>
            </div>
          </section>

          <section class="space-y-6 self-start rounded-md border border-line bg-sheet p-5 sm:p-6">
            <fieldset>
              <legend class="mb-2 text-sm font-medium text-ink/80">Format</legend>
              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="format in formats"
                  :key="format.value"
                  type="button"
                  class="rounded-md border px-3 py-2.5 text-sm font-medium transition-colors"
                  :class="
                    store.options.format === format.value
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line text-ink/75 hover:border-ink'
                  "
                  @click="store.options.format = format.value"
                >
                  {{ format.label }}
                </button>
              </div>
            </fieldset>

            <fieldset>
              <legend class="mb-2 text-sm font-medium text-ink/80">Resolution</legend>
              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="quality in qualities"
                  :key="quality.value"
                  type="button"
                  class="rounded-md border px-3 py-2 text-sm font-medium transition-colors"
                  :class="
                    store.options.dpi === quality.value
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line text-ink/75 hover:border-ink'
                  "
                  @click="store.options.dpi = quality.value"
                >
                  {{ quality.label }}
                  <span class="block font-mono text-[11px] opacity-60">{{ quality.hint }}</span>
                </button>
              </div>
            </fieldset>

            <label v-if="store.options.format !== 'png'" class="block text-sm font-medium text-ink/80">
              Image quality <span class="font-mono text-xs font-normal text-muted">{{ store.options.quality }}%</span>
              <input
                v-model.number="store.options.quality"
                type="range"
                min="40"
                max="100"
                step="2"
                class="mt-2 w-full accent-ink"
              />
            </label>

            <label class="block text-sm font-medium text-ink/80">
              Pages <span class="font-normal text-muted">(blank = all)</span>
              <input
                v-model="store.options.pages"
                type="text"
                placeholder="e.g. 1-3, 5"
                class="mt-1.5 w-full rounded-md border border-line bg-sheet px-3 py-2.5 text-sm outline-none focus:border-ink"
              />
            </label>

            <ProgressBar
              v-if="store.isProcessing"
              :value="store.progress"
              label="Creating images..."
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
              <template v-if="store.isProcessing">Processing...</template>
              <template v-else-if="store.selectedPages.length > 1">
                Download {{ store.selectedPages.length }} images (ZIP)
              </template>
              <template v-else>Download image</template>
            </button>
          </section>
        </div>
      </div>
    </template>
  </div>
</template>
