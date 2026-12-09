<script setup>
import { onUnmounted } from 'vue'
import { AlertCircle, Download, Eraser, RotateCcw } from '@lucide/vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import Loader from '@/components/shared/Loader.vue'
import { METADATA_FIELDS } from '@/composables/usePdfMetadata'
import { useMetadataStore } from '@/stores/useMetadataStore'
import { useReceiveHandoff } from '@/composables/useToolHandoff'
import { pluralize } from '@/utils/format'

const store = useMetadataStore()
useReceiveHandoff(store.addFile)
const fieldEntries = Object.entries(METADATA_FIELDS)

function formatDate(date) {
  return date
    ? date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
    : 'None'
}

onUnmounted(store.reset)
</script>

<template>
  <div :class="store.hasFile ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFile">
      <section class="mx-auto max-w-3xl">
        <h1 class="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          Edit Metadata<span class="text-accent">.</span>
        </h1>
        <p class="mt-4 text-base leading-7 text-muted">
          Edit or remove the title, author, and other info stored in your PDF.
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
      <ToolSeoSection tool="metadata" />
    </template>

    <template v-else>
      <div class="mx-auto max-w-3xl px-4 pt-8 sm:px-6 lg:px-8">
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <h1 class="font-display text-4xl leading-none">Edit Metadata</h1>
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

        <section v-else class="space-y-5 rounded-md border border-line bg-sheet p-5 sm:p-6">
          <div class="grid gap-4 sm:grid-cols-2">
            <label
              v-for="[key, field] in fieldEntries"
              :key="key"
              class="block text-sm font-medium text-ink/80"
            >
              {{ field.label }}
              <input
                v-model="store.fields[key]"
                type="text"
                placeholder="Empty"
                class="mt-1.5 w-full rounded-md border border-line bg-sheet px-3 py-2.5 text-sm outline-none placeholder:text-muted/60 focus:border-ink"
              />
            </label>
          </div>

          <div class="border-t border-line pt-5">
            <dl class="grid gap-2 font-mono text-xs text-muted sm:grid-cols-2">
              <div>
                <dt class="inline">Created:</dt>
                <dd class="inline text-ink/80">{{ formatDate(store.createdAt) }}</dd>
              </div>
              <div>
                <dt class="inline">Modified:</dt>
                <dd class="inline text-ink/80">{{ formatDate(store.modifiedAt) }}</dd>
              </div>
            </dl>
            <label class="mt-3 flex cursor-pointer items-center gap-2 text-sm text-ink/80">
              <input v-model="store.removeDates" type="checkbox" class="size-4 accent-ink" />
              Remove created & modified dates
            </label>
          </div>

          <p class="text-xs text-muted">Empty fields will be removed from the file.</p>

          <div
            v-if="store.error"
            class="flex items-start gap-2 rounded-md border border-accent/30 bg-accent/5 p-3 text-sm text-accent"
            role="alert"
          >
            <AlertCircle :size="17" class="mt-0.5 shrink-0" />{{ store.error }}
          </div>

          <div class="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <button
              class="inline-flex items-center justify-center gap-2 rounded-md border border-line px-4 py-3 text-sm font-medium text-ink/80 transition-colors hover:border-ink"
              @click="store.clearAll"
            >
              <Eraser :size="17" /> Clear all
            </button>
            <button
              :disabled="store.isProcessing"
              class="inline-flex items-center justify-center gap-2 rounded-md bg-ink px-5 py-3 text-sm font-semibold text-paper transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
              @click="store.process"
            >
              <Download :size="18" />
              {{ store.isProcessing ? 'Saving...' : 'Download PDF' }}
            </button>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>
