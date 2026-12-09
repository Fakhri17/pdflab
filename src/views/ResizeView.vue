<script setup>
import { onUnmounted } from 'vue'
import { AlertCircle, Download, RotateCcw } from '@lucide/vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import Loader from '@/components/shared/Loader.vue'
import ProgressBar from '@/components/shared/ProgressBar.vue'
import { PAPER_SIZES } from '@/composables/usePdfResize'
import { useResizeStore } from '@/stores/useResizeStore'
import { useReceiveHandoff } from '@/composables/useToolHandoff'
import { pluralize } from '@/utils/format'

const store = useResizeStore()
useReceiveHandoff(store.addFile)
const sizes = Object.entries(PAPER_SIZES)
const orientations = [
  { value: 'auto', label: 'Auto' },
  { value: 'portrait', label: 'Portrait' },
  { value: 'landscape', label: 'Landscape' },
]

onUnmounted(store.reset)
</script>

<template>
  <div :class="store.hasFile ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFile">
      <section class="mx-auto max-w-3xl">
        <h1 class="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          Resize PDF<span class="text-accent">.</span>
        </h1>
        <p class="mt-4 text-base leading-7 text-muted">
          Make every page A4, Letter, or another paper size.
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
      <ToolSeoSection tool="resize" />
    </template>

    <template v-else>
      <div class="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <h1 class="font-display text-4xl leading-none">Resize PDF</h1>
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
          <section
            class="flex min-h-[480px] flex-col items-center justify-center gap-3 rounded-md border border-line bg-line/25 p-6"
          >
            <div
              class="flex max-h-[640px] w-full items-center justify-center border border-ink/40 bg-white"
              :style="{
                aspectRatio: `${store.target.width} / ${store.target.height}`,
                padding: `${store.marginPercent}%`,
                maxWidth: store.target.width > store.target.height ? '36rem' : '26rem',
              }"
            >
              <img
                :src="store.preview"
                alt="First page preview"
                class="max-h-full max-w-full border border-line object-contain"
              />
            </div>
            <p class="font-mono text-xs text-muted">
              Page 1 on {{ PAPER_SIZES[store.options.size].label }}
              {{ store.target.width > store.target.height ? 'landscape' : 'portrait' }}
            </p>
          </section>

          <section class="space-y-6 rounded-md border border-line bg-sheet p-5 sm:p-6">
            <fieldset>
              <legend class="mb-2 text-sm font-medium text-ink/80">Paper size</legend>
              <div class="grid grid-cols-4 gap-2">
                <button
                  v-for="[key, paper] in sizes"
                  :key="key"
                  class="rounded-md border px-2 py-2.5 text-sm font-medium transition-colors"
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
              <legend class="mb-2 text-sm font-medium text-ink/80">Orientation</legend>
              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="orientation in orientations"
                  :key="orientation.value"
                  class="rounded-md border px-2 py-2.5 text-sm font-medium transition-colors"
                  :class="
                    store.options.orientation === orientation.value
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line text-ink/75 hover:border-ink'
                  "
                  @click="store.options.orientation = orientation.value"
                >
                  {{ orientation.label }}
                </button>
              </div>
              <p v-if="store.options.orientation === 'auto'" class="mt-2 text-xs text-muted">
                Follows the orientation of each original page.
              </p>
            </fieldset>

            <label class="block text-sm font-medium text-ink/80">
              Margin <span class="font-normal text-muted">(mm)</span>
              <input
                v-model.number="store.options.margin"
                type="number"
                min="0"
                max="50"
                class="mt-1.5 w-full rounded-md border border-line bg-sheet px-3 py-2.5 text-sm outline-none focus:border-ink"
              />
            </label>

            <p class="text-xs leading-5 text-muted">
              Page content is scaled down or up to fit. Links and form fields from the original PDF
              are not carried over.
            </p>

            <ProgressBar
              v-if="store.isProcessing"
              :value="store.progress"
              label="Resizing..."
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
