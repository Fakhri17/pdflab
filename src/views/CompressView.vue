<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  FileStack,
  FileText,
  Images,
  Info,
  Plus,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
  Zap,
} from '@lucide/vue'
import Loader from '@/components/shared/Loader.vue'
import PdfPreviewModal from '@/components/shared/PdfPreviewModal.vue'
import ProgressBar from '@/components/shared/ProgressBar.vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import { COMPRESS_LEVELS, useCompressStore } from '@/stores/useCompressStore'
import { useReceiveHandoff } from '@/composables/useToolHandoff'
import { pluralize } from '@/utils/format'

const METHODS = {
  optimized: { icon: ShieldCheck, label: 'Images optimized · text stays selectable' },
  rasterized: { icon: ScanLine, label: 'Pages rendered as images · text is no longer selectable' },
  original: { icon: Sparkles, label: 'Already optimal · original file kept' },
}

const store = useCompressStore()
useReceiveHandoff(store.addFiles)
const isDraggingFiles = ref(false)
const dragDepth = ref(0)
const levelOptions = Object.entries(COMPRESS_LEVELS)
const hasResults = computed(() => store.completedFiles.length > 0)
const previewEntry = ref(null)
const previewFile = computed(() => previewEntry.value?.result?.blob || previewEntry.value?.file || null)
const previewTitle = computed(() =>
  previewEntry.value?.result ? `Result · ${previewEntry.value.name}` : previewEntry.value?.name || 'Preview PDF',
)
const compressLabel = computed(() =>
  store.isRecompress ? `Recompress · ${COMPRESS_LEVELS[store.level].label}` : 'Compress PDF',
)

onUnmounted(() => store.reset())
watch(
  () => store.hasFiles,
  () => window.scrollTo({ top: 0 }),
)

function handleFiles(fileList, input) {
  store.addFiles(fileList)
  if (input) input.value = ''
}
function formatSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
function reduction(entry) {
  return Math.round((1 - entry.result.size / entry.size) * 100)
}
function resultWidth(entry) {
  return `${Math.max(2, Math.min(100, (entry.result.size / entry.size) * 100))}%`
}
function stageLabel(entry) {
  const { stage, done, total } = entry.stage || {}
  if (stage === 'images') return total ? `Compressing images ${done}/${total}` : 'Optimizing PDF structure'
  if (stage === 'render') return `Rendering pages ${done}/${total}`
  return 'Reading PDF...'
}
function hasDraggedFiles(event) {
  return Array.from(event.dataTransfer?.types || []).includes('Files')
}
function handleDragEnter(event) {
  if (!hasDraggedFiles(event)) return
  event.preventDefault()
  dragDepth.value += 1
  isDraggingFiles.value = true
}
function handleDragLeave(event) {
  if (!isDraggingFiles.value) return
  event.preventDefault()
  dragDepth.value = Math.max(0, dragDepth.value - 1)
  if (!dragDepth.value) isDraggingFiles.value = false
}
function handleDrop(event) {
  if (!hasDraggedFiles(event)) return
  event.preventDefault()
  dragDepth.value = 0
  isDraggingFiles.value = false
  handleFiles(event.dataTransfer?.files)
}
</script>

<template>
  <div
    class="min-h-[70vh]"
    @dragenter="handleDragEnter"
    @dragover.prevent
    @dragleave="handleDragLeave"
    @drop="handleDrop"
  >
    <template v-if="!store.hasFiles">
      <section class="mx-auto max-w-3xl px-4 py-10 sm:py-14">
        <h1 class="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          Compress PDF<span class="text-accent">.</span>
        </h1>
        <p class="mt-4 text-base leading-7 text-muted">
          Shrink your PDF so it is easier to send.
        </p>
        <section class="mt-10">
          <UploadZone hint="Large files take longer" @files="handleFiles" />
          <div v-if="store.error" class="mt-4 flex items-start gap-3 rounded-md border border-accent/30 bg-accent/5 p-4 text-sm text-accent" role="alert">
            <AlertCircle :size="19" class="mt-0.5 shrink-0" /> {{ store.error }}
          </div>
        </section>
        <ToolSeoSection tool="compress" />
      </section>
    </template>

    <template v-else>
      <section class="sticky top-[57px] z-20 border-b border-line bg-paper px-4 py-3 lg:px-8">
        <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <span class="mr-2 font-display text-2xl leading-none">Compress</span>
            <label class="inline-flex cursor-pointer items-center gap-2 rounded-md border border-line bg-sheet px-3 py-2 text-sm font-medium text-ink/80 hover:border-muted/40 hover:text-ink">
              <Plus :size="17" /> Add PDF
              <input type="file" accept="application/pdf,.pdf" multiple class="hidden" @change="handleFiles($event.target.files, $event.target)" />
            </label>
            <button class="rounded-md border border-line p-2 text-muted hover:border-accent/40 hover:bg-accent/10 hover:text-accent disabled:opacity-50" title="Remove all files" :disabled="store.isProcessing" @click="store.reset"><Trash2 :size="18" /></button>
          </div>
          <button :disabled="!store.canCompress" class="inline-flex min-w-44 items-center justify-center gap-2 rounded-md bg-ink px-6 py-2.5 text-sm font-semibold text-paper hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50" @click="store.processCompress">
            <Loader v-if="store.isProcessing" label="Processing..." class="text-paper" />
            <template v-else-if="store.isRecompress">{{ compressLabel }} <RefreshCw :size="17" /></template>
            <template v-else>{{ compressLabel }} <Zap :size="17" /></template>
          </button>
        </div>
      </section>

      <section class="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <fieldset :disabled="store.isProcessing" class="mb-6">
          <legend class="mb-3 text-sm font-semibold text-ink">Compression level</legend>
          <div class="grid gap-3 sm:grid-cols-3">
            <label
              v-for="[key, option] in levelOptions"
              :key="key"
              class="cursor-pointer rounded-md border bg-sheet p-4 transition has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60"
              :class="store.level === key ? 'border-ink ring-2 ring-ink/10' : 'border-line hover:border-muted/40'"
            >
              <input v-model="store.level" type="radio" name="compress-level" :value="key" class="sr-only" />
              <div class="flex items-center justify-between gap-2">
                <span class="font-semibold" :class="store.level === key ? 'text-accent' : 'text-ink'">{{ option.label }}</span>
                <CheckCircle2 v-if="store.level === key" :size="18" class="text-accent" />
                <span v-else-if="key === 'medium'" class="rounded-full bg-line/50 px-2 py-0.5 text-[11px] font-semibold text-accent">Recommended</span>
              </div>
              <p class="mt-1 text-sm text-ink/75">{{ option.description }}</p>
              <p class="mt-2 text-xs text-muted">{{ option.detail }}</p>
            </label>
          </div>
          <p v-if="store.isRecompress && !store.isProcessing" class="mt-3 flex items-center gap-2 text-sm text-accent">
            <Info :size="16" class="shrink-0" /> Level changed. Click "{{ compressLabel }}" to apply it to {{ pluralize(store.pendingFiles.length, 'file') }}.
          </p>
        </fieldset>

        <div v-if="hasResults" class="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div class="rounded-md border border-line bg-sheet p-4">
            <p class="text-xs font-medium text-muted">Files done</p>
            <p class="mt-1 text-xl font-semibold text-ink">{{ store.completedFiles.length }}<span class="text-sm font-medium text-muted"> / {{ store.files.length }}</span></p>
          </div>
          <div class="rounded-md border border-line bg-sheet p-4">
            <p class="text-xs font-medium text-muted">Original size</p>
            <p class="mt-1 text-xl font-semibold text-ink">{{ formatSize(store.summary.originalSize) }}</p>
          </div>
          <div class="rounded-md border border-line bg-sheet p-4">
            <p class="text-xs font-medium text-muted">Compressed size</p>
            <p class="mt-1 text-xl font-semibold text-ink">{{ formatSize(store.summary.resultSize) }}</p>
          </div>
          <div class="rounded-md border border-emerald-200 bg-emerald-50 p-4">
            <p class="text-xs font-medium text-emerald-700">Total saved</p>
            <p class="mt-1 text-xl font-semibold text-emerald-700">
              {{ store.summary.saved > 0 ? formatSize(store.summary.saved) : '0 KB' }}<span class="text-sm font-semibold"> · {{ store.summary.percent }}%</span>
            </p>
          </div>
        </div>

        <ProgressBar v-if="store.isProcessing" :value="store.processProgress" :label="`Processing ${store.currentFileName}`" class="mb-6" />
        <div v-if="isDraggingFiles" class="mb-5 rounded-md border border-dashed border-ink bg-line/50 p-8 text-center text-accent"><UploadCloud :size="32" class="mx-auto mb-2" /><strong>Drop PDFs to add them</strong></div>

        <div class="space-y-4">
          <article v-for="entry in store.files" :key="entry.id" class="rounded-md border border-line bg-sheet p-5 transition hover:border-muted/40">
            <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex min-w-0 items-center gap-3">
                <span class="grid size-11 shrink-0 place-items-center rounded-md bg-line/50 text-accent"><FileStack :size="21" /></span>
                <div class="min-w-0">
                  <h2 class="truncate font-semibold text-ink">{{ entry.name }}</h2>
                  <p class="text-sm text-muted">Original size: {{ formatSize(entry.size) }}</p>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <span v-if="entry.status === 'queued'" class="rounded-full bg-line/40 px-3 py-1 text-xs font-semibold text-ink/75">Ready</span>
                <span v-else-if="entry.status === 'processing'" class="inline-flex items-center gap-2 rounded-full bg-line/50 px-3 py-1 text-xs font-semibold text-accent"><Loader label="Processing..." /></span>
                <span v-else-if="entry.status === 'done'" class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"><CheckCircle2 :size="14" /> Done · {{ COMPRESS_LEVELS[entry.result.level].label }}</span>
                <span v-else class="rounded-full bg-accent/5 px-3 py-1 text-xs font-semibold text-accent">Failed</span>
                <button v-if="entry.status !== 'processing'" class="rounded-md p-2 text-muted hover:bg-line/50 hover:text-ink" :title="entry.result ? 'Preview result' : 'Preview file'" @click="previewEntry = entry"><Eye :size="17" /></button>
                <button v-if="!store.isProcessing" class="rounded-md p-2 text-muted hover:bg-accent/10 hover:text-accent" title="Remove file" @click="store.removeFile(entry.id)"><Trash2 :size="17" /></button>
              </div>
            </div>
            <p v-if="entry.warning" class="mt-3 text-xs text-amber-700">⚠ {{ entry.warning }}</p>
            <ProgressBar v-if="entry.status === 'processing'" :value="entry.progress" :label="stageLabel(entry)" class="mt-4" />
            <p v-if="entry.status === 'error'" class="mt-3 flex items-center gap-2 text-sm text-accent"><AlertCircle :size="17" /> {{ entry.error }}</p>

            <div v-if="entry.status === 'done'" class="mt-4 space-y-4 rounded-md bg-line/20 p-4 text-sm">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <p class="font-semibold text-ink">
                  {{ formatSize(entry.size) }} → <span class="text-emerald-700">{{ formatSize(entry.result.size) }}</span>
                </p>
                <span v-if="reduction(entry) > 0" class="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">−{{ reduction(entry) }}%</span>
                <span v-else class="rounded-full bg-line/60 px-3 py-1 text-xs font-semibold text-ink/75">No change</span>
              </div>

              <div class="space-y-1.5">
                <div class="flex items-center gap-3 text-xs text-muted">
                  <span class="w-10 shrink-0">Before</span>
                  <div class="h-2.5 flex-1 rounded-full bg-line" />
                </div>
                <div class="flex items-center gap-3 text-xs text-muted">
                  <span class="w-10 shrink-0">After</span>
                  <div class="h-2.5 flex-1 rounded-full bg-line/60">
                    <div class="h-full rounded-full bg-emerald-500 transition-all duration-700" :style="{ width: resultWidth(entry) }" />
                  </div>
                </div>
              </div>

              <div class="flex flex-wrap gap-2 text-xs text-ink/75">
                <span class="inline-flex items-center gap-1.5 rounded-full border border-line bg-sheet px-2.5 py-1"><FileText :size="14" /> {{ pluralize(entry.result.pageCount, 'page') }}</span>
                <span v-if="entry.result.imagesTotal" class="inline-flex items-center gap-1.5 rounded-full border border-line bg-sheet px-2.5 py-1"><Images :size="14" /> {{ entry.result.imagesCompressed }} of {{ pluralize(entry.result.imagesTotal, 'image') }} compressed</span>
                <span class="inline-flex items-center gap-1.5 rounded-full border border-line bg-sheet px-2.5 py-1">
                  <component :is="METHODS[entry.result.method].icon" :size="14" /> {{ METHODS[entry.result.method].label }}
                </span>
              </div>

              <div class="flex flex-wrap justify-end gap-2">
                <button class="inline-flex items-center gap-1 rounded-md border border-line bg-sheet px-3 py-2 text-xs font-semibold text-ink/80 hover:border-muted/40 hover:text-ink" @click="previewEntry = entry"><Eye :size="15" /> Preview result</button>
                <button class="inline-flex items-center gap-1 rounded-md bg-ink px-3 py-2 text-xs font-semibold text-paper hover:bg-accent" @click="store.downloadResult(entry)"><Download :size="15" /> Download</button>
              </div>
            </div>
          </article>
        </div>
        <div v-if="store.completedFiles.length > 1 && !store.isProcessing" class="mt-6 flex justify-end"><button class="inline-flex items-center gap-2 rounded-md bg-ink px-5 py-3 text-sm font-semibold text-paper hover:bg-accent" @click="store.downloadAll"><Download :size="17" /> Download all (ZIP)</button></div>
        <div v-if="store.error" class="mt-5 flex items-start gap-3 rounded-md border border-accent/30 bg-accent/5 p-4 text-sm text-accent" role="alert"><AlertCircle :size="19" class="mt-0.5 shrink-0" /> {{ store.error }}</div>
      </section>
    </template>
  </div>
  <PdfPreviewModal
    :open="!!previewEntry"
    :file="previewFile"
    :title="previewTitle"
    :can-rotate="false"
    :can-delete="false"
    @close="previewEntry = null"
  />
</template>
