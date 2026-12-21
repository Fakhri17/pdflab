<script setup>
import { computed, onUnmounted, ref } from 'vue'
import {
  AlertCircle,
  ArrowRight,
  Minus,
  Plus,
  Trash2,
  UploadCloud,
} from '@lucide/vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import Loader from '@/components/shared/Loader.vue'
import ProgressBar from '@/components/shared/ProgressBar.vue'
import PdfPreviewModal from '@/components/shared/PdfPreviewModal.vue'
import PagePreview from '@/features/split/components/PagePreview.vue'
import { useSplitStore } from '@/stores/split'
import { useReceiveHandoff } from '@/composables/useToolHandoff'
import { pluralize } from '@/utils/format'

const store = useSplitStore()
useReceiveHandoff(store.addFiles)

onUnmounted(() => {
  store.reset()
})
const readyCount = computed(() => store.files.filter((file) => file.status === 'ready').length)
const allFilesReady = computed(() => readyCount.value === store.files.length)
const hasLoadingFiles = computed(() => store.files.some((file) => file.status === 'loading'))
const finishLabel = computed(() => {
  if (!store.combinedSplitPoints.length) return 'Finish'
  return `Split (${store.outputCount} PDF${store.outputCount > 1 ? 's' : ''})`
})
const isDraggingFiles = ref(false)
const externalDragDepth = ref(0)
const isPageDragging = ref(false)
const previewOpen = ref(false)
const previewPage = ref(null)

function openPreview(page) {
  previewPage.value = page
  previewOpen.value = true
}
function closePreview() {
  previewOpen.value = false
  previewPage.value = null
}
function handlePreviewPageChange(pageNumber) {
  const nextPage = store.orderedPages.find(
    (page) => page.fileId === previewPage.value?.fileId && page.number === pageNumber,
  )
  if (nextPage) previewPage.value = nextPage
}
function rotatePreview() {
  if (previewPage.value) store.rotatePage(previewPage.value.id)
}
function removePreview() {
  if (previewPage.value) store.removePage(previewPage.value.id)
}

function handleFiles(fileList, input) {
  store.addFiles(fileList)
  if (input) input.value = ''
}

function changeSplitInterval(step) {
  store.setSplitEveryCount(store.splitEveryCount + step)
}

function handlePageAction(action, page) {
  const actions = {
    zoom: store.zoomPage,
    rotate: store.rotatePage,
    duplicate: store.duplicatePage,
    remove: store.removePage,
  }
  actions[action]?.(page.id)
}

function hasDraggedFiles(event) {
  return Array.from(event.dataTransfer?.types || []).includes('Files')
}

function handlePreviewDragEnter(event) {
  if (isPageDragging.value || !hasDraggedFiles(event)) return
  event.preventDefault()
  externalDragDepth.value += 1
  isDraggingFiles.value = true
}

function handlePreviewDragOver(event) {
  if (isPageDragging.value || !hasDraggedFiles(event)) return
  event.preventDefault()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
}

function handlePreviewDragLeave(event) {
  if (!isDraggingFiles.value) return
  event.preventDefault()
  externalDragDepth.value = Math.max(0, externalDragDepth.value - 1)
  if (!externalDragDepth.value) isDraggingFiles.value = false
}

function handlePreviewDrop(event) {
  if (isPageDragging.value || !hasDraggedFiles(event)) return
  event.preventDefault()
  externalDragDepth.value = 0
  isDraggingFiles.value = false
  handleFiles(event.dataTransfer?.files)
}
</script>

<template>
  <div :class="store.hasFiles ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFiles">
      <section class="mx-auto max-w-3xl">
        <h1 class="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          Split PDF<span class="text-accent">.</span>
        </h1>
        <p class="mt-4 text-base leading-7 text-muted">
          Pick split points from the page previews, then download the results.
        </p>
      </section>

      <section class="mx-auto mt-10 max-w-3xl">
        <UploadZone @files="handleFiles" />
        <div
          v-if="store.error"
          class="mt-4 flex items-start gap-3 rounded-md border border-accent/30 bg-accent/5 p-4 text-left text-sm text-accent"
          role="alert"
        >
          <AlertCircle :size="19" class="mt-0.5 shrink-0" />
          <p>{{ store.error }}</p>
        </div>
      </section>
      <ToolSeoSection tool="split" />
    </template>

    <template v-else>
      <section
        class="sticky top-[57px] z-20 border-b border-line bg-paper px-4 py-3 lg:px-8"
      >
        <div
          class="mx-auto flex max-w-[1600px] flex-col gap-3 xl:flex-row xl:items-center xl:justify-between"
        >
          <div class="flex flex-wrap items-center gap-2">
            <span class="mr-2 font-display text-2xl leading-none">Split</span>
            <label
              class="inline-flex cursor-pointer items-center gap-2 rounded-md border border-line bg-sheet px-3 py-2 text-sm font-medium text-ink/80 transition hover:border-muted/40 hover:text-ink"
            >
              <Plus :size="17" /> Add PDF
              <input
                type="file"
                accept="application/pdf,.pdf"
                multiple
                class="hidden"
                @change="handleFiles($event.target.files, $event.target)"
              />
            </label>
            <button
              class="rounded-md border border-line p-2 text-muted transition hover:border-accent/40 hover:bg-accent/10 hover:text-accent"
              title="Remove all files"
              @click="store.reset"
            >
              <Trash2 :size="18" />
            </button>
          </div>

          <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label
              class="flex cursor-pointer select-none items-center gap-2 text-sm font-medium text-ink/80"
            >
              <input
                type="checkbox"
                class="size-4 rounded border-muted/40 accent-ink"
                :checked="store.splitEveryEnabled"
                @change="store.setSplitEveryEnabled($event.target.checked)"
              />
              Split every
            </label>
            <div
              class="flex h-10 items-center overflow-hidden rounded-md border border-line bg-sheet"
            >
              <button
                class="grid h-full w-10 place-items-center text-muted transition hover:bg-line/20 disabled:opacity-30"
                :disabled="store.splitEveryCount <= 1"
                @click="changeSplitInterval(-1)"
              >
                <Minus :size="16" />
              </button>
              <input
                type="number"
                min="1"
                :value="store.splitEveryCount"
                class="h-full w-12 border-x border-line text-center text-sm font-semibold outline-none"
                @change="store.setSplitEveryCount($event.target.value)"
              />
              <button
                class="grid h-full w-10 place-items-center text-muted transition hover:bg-line/20"
                @click="changeSplitInterval(1)"
              >
                <Plus :size="16" />
              </button>
            </div>
            <span class="text-sm text-ink/75">{{ store.splitEveryCount === 1 ? 'page' : 'pages' }}</span>
            <button
              :disabled="
                !readyCount || !allFilesReady || !store.orderedPages.length || store.isProcessing
              "
              class="inline-flex min-w-44 items-center justify-center gap-2 rounded-md bg-ink px-6 py-2.5 text-sm font-semibold text-paper transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
              @click="store.processSplit"
            >
              <Loader v-if="store.isProcessing" label="Processing..." class="text-paper" />
              <template v-else>{{ finishLabel }} <ArrowRight :size="17" /></template>
            </button>
          </div>
        </div>
      </section>

      <ProgressBar
        v-if="hasLoadingFiles"
        class="mx-auto mt-4 max-w-4xl px-4"
        :value="store.files.reduce((total, file) => total + file.progress, 0) / store.files.length"
        label="Preparing PDF preview..."
      />

      <section
        class="relative min-h-[62vh] bg-line/25 px-4 py-8 sm:px-6 lg:px-8"
        @dragenter="handlePreviewDragEnter"
        @dragover="handlePreviewDragOver"
        @dragleave="handlePreviewDragLeave"
        @drop="handlePreviewDrop"
      >
        <div
          v-if="isDraggingFiles"
          class="pointer-events-none absolute inset-4 z-30 grid place-items-center rounded-md border border-dashed border-ink bg-paper/90 text-center text-accent"
        >
          <div>
            <UploadCloud :size="36" class="mx-auto mb-3" />
            <p class="font-semibold">Drop PDFs to add them</p>
          </div>
        </div>

        <div class="mx-auto max-w-[1600px] pb-5">
          <div class="flex flex-col items-center">
            <div v-if="store.orderedPages.length" class="flex shrink-0 items-start">
              <PagePreview
                :pages="store.orderedPages"
                :splittable="true"
                :split-points="store.combinedSplitPoints"
                grid
                @toggle-split="store.toggleCombinedSplitPoint($event)"
                @page-action="handlePageAction"
                @page-preview="openPreview"
                @drag-start="isPageDragging = true"
                @drag-end="isPageDragging = false"
              />
            </div>
            <div
              v-for="file in store.files.filter((item) => !item.pages.length)"
              :key="file.id"
              class="mr-6 grid h-64 w-44 shrink-0 place-items-center rounded-md border border-line bg-sheet/70 px-4 text-center"
            >
              <div v-if="file.status === 'loading'"><Loader :label="file.label" /></div>
              <div v-else class="flex items-center gap-2 text-sm text-accent">
                <AlertCircle :size="19" class="shrink-0" /> {{ file.error }}
              </div>
            </div>

            <label
              class="ml-4 grid h-64 w-44 shrink-0 cursor-pointer place-items-center rounded-md border border-dashed border-muted/40 bg-sheet/40 px-5 text-center text-sm font-medium text-accent transition hover:border-ink hover:bg-sheet/70"
            >
              <span><UploadCloud :size="24" class="mx-auto mb-3" />Add or drop PDFs</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                multiple
                class="hidden"
                @change="handleFiles($event.target.files, $event.target)"
              />
            </label>
          </div>
        </div>
      </section>

      <div
        v-if="store.error"
        class="mx-auto mt-4 flex max-w-4xl items-start gap-3 rounded-md border border-accent/30 bg-accent/5 p-4 text-sm text-accent"
      >
        <AlertCircle :size="19" class="mt-0.5 shrink-0" />
        <p>{{ store.error }}</p>
      </div>
      <div class="mx-auto mt-4 max-w-4xl px-4 text-center text-xs text-muted">
        {{ pluralize(store.outputCount, 'output file') }} · Click the scissors to split, drag pages to
        reorder them.
      </div>
      <ProgressBar
        v-if="store.isProcessing"
        class="mx-auto mt-4 max-w-4xl px-4"
        :value="store.processProgress"
        label="Creating output files..."
      />
    </template>
  </div>
  <PdfPreviewModal
    :open="previewOpen"
    :file="previewPage?.file"
    :page="previewPage?.number || 1"
    :rotation="previewPage?.rotation || 0"
    :title="previewPage ? `${previewPage.fileName} · Page ${previewPage.number}` : 'Preview PDF'"
    delete-label="Delete page"
    @close="closePreview"
    @page-change="handlePreviewPageChange"
    @rotate="rotatePreview"
    @remove="removePreview"
  />
</template>
