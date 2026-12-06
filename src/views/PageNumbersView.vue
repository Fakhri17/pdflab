<script setup>
import { onUnmounted } from 'vue'
import { AlertCircle, Download, RotateCcw } from '@lucide/vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import Loader from '@/components/shared/Loader.vue'
import ProgressBar from '@/components/shared/ProgressBar.vue'
import { NUMBER_FORMATS } from '@/composables/usePdfPageNumbers'
import { usePageNumbersStore } from '@/stores/usePageNumbersStore'
import { pluralize } from '@/utils/format'

const store = usePageNumbersStore()
const positions = [
  { value: 'top-left', label: 'Top left' },
  { value: 'top-center', label: 'Top center' },
  { value: 'top-right', label: 'Top right' },
  { value: 'bottom-left', label: 'Bottom left' },
  { value: 'bottom-center', label: 'Bottom center' },
  { value: 'bottom-right', label: 'Bottom right' },
]
const formats = Object.entries(NUMBER_FORMATS)

onUnmounted(store.reset)
</script>

<template>
  <div :class="store.hasFile ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFile">
      <section class="mx-auto max-w-3xl">
        <h1 class="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          Page Numbers<span class="text-accent">.</span>
        </h1>
        <p class="mt-4 text-base leading-7 text-muted">Add numbers to every page of your PDF.</p>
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
      <ToolSeoSection tool="page-numbers" />
    </template>

    <template v-else>
      <div class="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <h1 class="font-display text-4xl leading-none">Page Numbers</h1>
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
            <img
              v-if="store.preview"
              :src="store.preview"
              :alt="`Preview of page ${store.previewPage}`"
              class="max-h-[720px] max-w-full border border-line bg-white object-contain"
            />
            <p class="font-mono text-xs text-muted">Page {{ store.previewPage }}</p>
            <p v-if="store.previewError" class="text-xs text-amber-700">
              Could not update the preview: {{ store.previewError }}
            </p>
          </section>

          <section class="space-y-6 rounded-md border border-line bg-sheet p-5 sm:p-6">
            <fieldset>
              <legend class="mb-2 text-sm font-medium text-ink/80">Position</legend>
              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="position in positions"
                  :key="position.value"
                  class="rounded-md border px-2 py-2 text-xs font-medium transition-colors"
                  :class="
                    store.options.position === position.value
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line text-ink/75 hover:border-ink'
                  "
                  @click="store.options.position = position.value"
                >
                  {{ position.label }}
                </button>
              </div>
            </fieldset>

            <label class="block text-sm font-medium text-ink/80">
              Format
              <select
                v-model="store.options.format"
                class="mt-1.5 w-full rounded-md border border-line bg-sheet px-3 py-2.5 text-sm outline-none focus:border-ink"
              >
                <option v-for="[key, format] in formats" :key="key" :value="key">
                  {{ format.label }}
                </option>
              </select>
            </label>

            <div class="grid grid-cols-2 gap-3">
              <label class="block text-sm font-medium text-ink/80">
                Start at
                <input
                  v-model.number="store.options.start"
                  type="number"
                  min="1"
                  class="mt-1.5 w-full rounded-md border border-line bg-sheet px-3 py-2.5 text-sm outline-none focus:border-ink"
                />
              </label>
              <label class="block text-sm font-medium text-ink/80">
                Font size
                <input
                  v-model.number="store.options.fontSize"
                  type="number"
                  min="6"
                  max="48"
                  class="mt-1.5 w-full rounded-md border border-line bg-sheet px-3 py-2.5 text-sm outline-none focus:border-ink"
                />
              </label>
            </div>

            <label class="block text-sm font-medium text-ink/80">
              Pages <span class="font-normal text-muted">(blank = all)</span>
              <input
                v-model="store.options.pages"
                type="text"
                placeholder="e.g. 2-10"
                class="mt-1.5 w-full rounded-md border border-line bg-sheet px-3 py-2.5 text-sm outline-none focus:border-ink"
              />
            </label>

            <ProgressBar
              v-if="store.isProcessing"
              :value="store.progress"
              label="Adding numbers..."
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
