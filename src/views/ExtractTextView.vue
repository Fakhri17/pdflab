<script setup>
import { onUnmounted } from 'vue'
import { AlertCircle, Check, Copy, Download, RotateCcw } from '@lucide/vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import ProgressBar from '@/components/shared/ProgressBar.vue'
import { useExtractTextStore } from '@/stores/useExtractTextStore'
import { useReceiveHandoff } from '@/composables/useToolHandoff'
import { pluralize } from '@/utils/format'

const store = useExtractTextStore()
useReceiveHandoff(store.addFile)

const formats = [
  { value: 'txt', label: '.txt' },
  { value: 'md', label: '.md' },
  { value: 'json', label: '.json' },
]

onUnmounted(store.reset)
</script>

<template>
  <div :class="store.hasFile ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFile">
      <section class="mx-auto max-w-3xl">
        <h1 class="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          Extract Text<span class="text-accent">.</span>
        </h1>
        <p class="mt-4 text-base leading-7 text-muted">
          Pull all the text out of a PDF, then copy it or save it as .txt, .md, or .json.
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
      <ToolSeoSection tool="extract-text" />
    </template>

    <template v-else>
      <div class="mx-auto max-w-5xl px-4 pt-8 sm:px-6 lg:px-8">
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <h1 class="font-display text-4xl leading-none">Extract Text</h1>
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

        <div v-if="store.isProcessing" class="rounded-md border border-line bg-sheet p-8">
          <ProgressBar :value="store.progress" label="Extracting text..." />
        </div>

        <div
          v-else-if="!store.hasText"
          class="rounded-md border border-line bg-sheet p-8 text-sm leading-6 text-ink/80"
        >
          This PDF has no extractable text. That usually means it is a scan or a photo.
        </div>

        <template v-else>
          <div
            class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-sheet p-3"
          >
            <div class="flex flex-wrap items-center gap-4">
              <label class="flex items-center gap-2 text-sm text-ink/80">
                Pages
                <input
                  v-model="store.pageRange"
                  type="text"
                  placeholder="All (e.g. 1-3, 5)"
                  class="w-36 rounded-md border border-line bg-paper px-2.5 py-1.5 text-xs outline-none focus:border-ink"
                />
              </label>
              <label
                v-if="store.format !== 'json'"
                class="flex cursor-pointer items-center gap-2 text-sm text-ink/80"
              >
                <input v-model="store.showPageBreaks" type="checkbox" class="size-4 accent-ink" />
                Page separators
              </label>
              <span class="font-mono text-xs text-muted">
                {{ pluralize(store.wordCount, 'word') }} ·
                {{ store.selectedPages.length }} / {{ pluralize(store.pages.length, 'page') }}
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <div class="flex rounded-md border border-line bg-paper p-0.5">
                <button
                  v-for="item in formats"
                  :key="item.value"
                  type="button"
                  class="rounded px-2.5 py-1 font-mono text-xs font-medium transition-colors"
                  :class="
                    store.format === item.value
                      ? 'bg-ink text-paper'
                      : 'text-ink/75 hover:text-ink'
                  "
                  @click="store.format = item.value"
                >
                  {{ item.label }}
                </button>
              </div>
              <button
                type="button"
                class="inline-flex items-center gap-2 rounded-md border border-line bg-sheet px-3 py-2 text-sm font-medium text-ink/80 transition-colors hover:border-ink disabled:opacity-40"
                :disabled="!store.selectedPages.length"
                @click="store.copy"
              >
                <Check v-if="store.copied" :size="16" class="text-emerald-700" />
                <Copy v-else :size="16" />
                {{ store.copied ? 'Copied' : 'Copy' }}
              </button>
              <button
                type="button"
                class="inline-flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-sm font-semibold text-paper transition-colors hover:bg-accent disabled:opacity-40"
                :disabled="!store.selectedPages.length"
                @click="store.download"
              >
                <Download :size="16" /> Download .{{ store.format }}
              </button>
            </div>
          </div>

          <p v-if="!store.selectedPages.length" class="mb-3 text-sm text-accent">
            Page range is not valid. Enter numbers between 1 and {{ store.pages.length }}.
          </p>

          <textarea
            :value="store.outputText"
            readonly
            aria-label="Extracted text"
            class="h-[65vh] w-full resize-y rounded-md border border-line bg-sheet p-4 font-mono text-sm leading-6 text-ink outline-none focus:border-ink"
          />
        </template>

        <div
          v-if="store.error"
          class="mt-4 flex items-start gap-2 rounded-md border border-accent/30 bg-accent/5 p-3 text-sm text-accent"
          role="alert"
        >
          <AlertCircle :size="17" class="mt-0.5 shrink-0" />{{ store.error }}
        </div>
      </div>
    </template>
  </div>
</template>
