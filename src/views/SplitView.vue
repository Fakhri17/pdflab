<script setup>
import { computed, onUnmounted, ref } from 'vue'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Files,
  Minus,
  Plus,
  Scissors,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from '@lucide/vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import Loader from '@/components/shared/Loader.vue'
import ProgressBar from '@/components/shared/ProgressBar.vue'
import PdfPreviewModal from '@/components/shared/PdfPreviewModal.vue'
import PagePreview from '@/features/split/components/PagePreview.vue'
import { useSplitStore } from '@/stores/split'

const store = useSplitStore()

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
  <main :class="store.hasFiles ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFiles">
      <section class="mx-auto max-w-3xl text-center">
        <div
          class="mb-5 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700"
        >
          <Files :size="14" /> PDF TOOLKIT · SPLIT
        </div>
        <h1 class="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
          Pisahkan PDF dengan <span class="text-indigo-600">lebih mudah.</span>
        </h1>
        <p class="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-500 sm:text-lg">
          Tentukan titik potong langsung dari preview halaman, lalu unduh hasilnya. Cepat, privat,
          dan seluruhnya berjalan di browser Anda.
        </p>
      </section>

      <section class="mx-auto mt-10 max-w-3xl">
        <UploadZone @files="handleFiles" />
        <div
          v-if="store.error"
          class="mt-4 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-left text-sm text-red-700"
          role="alert"
        >
          <AlertCircle :size="19" class="mt-0.5 shrink-0" />
          <p>{{ store.error }}</p>
        </div>
        <div class="mt-6 grid gap-3 text-center text-xs text-slate-500 sm:grid-cols-3">
          <div class="flex items-center justify-center gap-2">
            <ShieldCheck :size="16" class="text-emerald-500" /> Tidak ada upload ke server
          </div>
          <div class="flex items-center justify-center gap-2">
            <CheckCircle2 :size="16" class="text-emerald-500" /> Mendukung banyak file
          </div>
          <div class="flex items-center justify-center gap-2">
            <CheckCircle2 :size="16" class="text-emerald-500" /> PDF tetap aman
          </div>
        </div>
      </section>
    </template>

    <template v-else>
      <section
        class="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur lg:px-8"
      >
        <div
          class="mx-auto flex max-w-[1600px] flex-col gap-3 xl:flex-row xl:items-center xl:justify-between"
        >
          <div class="flex flex-wrap items-center gap-2">
            <span
              class="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700"
            >
              <Scissors :size="17" /> Split
            </span>
            <label
              class="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
            >
              <Plus :size="17" /> Tambah PDF
              <input
                type="file"
                accept="application/pdf,.pdf"
                multiple
                class="hidden"
                @change="handleFiles($event.target.files, $event.target)"
              />
            </label>
            <button
              class="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              title="Hapus semua file"
              @click="store.reset"
            >
              <Trash2 :size="18" />
            </button>
          </div>

          <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label
              class="flex cursor-pointer select-none items-center gap-2 text-sm font-medium text-slate-700"
            >
              <input
                type="checkbox"
                class="size-4 rounded border-slate-300 accent-indigo-600"
                :checked="store.splitEveryEnabled"
                @change="store.setSplitEveryEnabled($event.target.checked)"
              />
              Pisah setiap
            </label>
            <div
              class="flex h-10 items-center overflow-hidden rounded-lg border border-slate-200 bg-white"
            >
              <button
                class="grid h-full w-10 place-items-center text-slate-500 transition hover:bg-slate-50 disabled:opacity-30"
                :disabled="store.splitEveryCount <= 1"
                @click="changeSplitInterval(-1)"
              >
                <Minus :size="16" />
              </button>
              <input
                type="number"
                min="1"
                :value="store.splitEveryCount"
                class="h-full w-12 border-x border-slate-200 text-center text-sm font-semibold outline-none"
                @change="store.setSplitEveryCount($event.target.value)"
              />
              <button
                class="grid h-full w-10 place-items-center text-slate-500 transition hover:bg-slate-50"
                @click="changeSplitInterval(1)"
              >
                <Plus :size="16" />
              </button>
            </div>
            <span class="text-sm text-slate-600">halaman</span>
            <button
              :disabled="!readyCount || !allFilesReady || !store.orderedPages.length || store.isProcessing"
              class="inline-flex min-w-44 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              @click="store.processSplit"
            >
              <Loader v-if="store.isProcessing" label="Memproses..." class="text-white" />
              <template v-else>{{ finishLabel }} <ArrowRight :size="17" /></template>
            </button>
          </div>
        </div>
      </section>

      <ProgressBar
        v-if="hasLoadingFiles"
        class="mx-auto mt-4 max-w-4xl px-4"
        :value="store.files.reduce((total, file) => total + file.progress, 0) / store.files.length"
        label="Menyiapkan preview PDF..."
      />

      <section
        class="relative min-h-[62vh] bg-indigo-50/45 px-4 py-8 sm:px-6 lg:px-8"
        @dragenter="handlePreviewDragEnter"
        @dragover="handlePreviewDragOver"
        @dragleave="handlePreviewDragLeave"
        @drop="handlePreviewDrop"
      >
        <div
          v-if="isDraggingFiles"
          class="pointer-events-none absolute inset-4 z-30 grid place-items-center rounded-2xl border-2 border-dashed border-indigo-500 bg-indigo-50/90 text-center text-indigo-700 backdrop-blur-sm"
        >
          <div>
            <UploadCloud :size="36" class="mx-auto mb-3" />
            <p class="font-semibold">Lepaskan PDF untuk menambah file</p>
          </div>
        </div>

        <div class="mx-auto max-w-[1600px] pb-5">
          <div class="flex flex-col items-center">
            <div
              v-if="store.orderedPages.length"
              class="flex shrink-0 items-start"
            >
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
              class="mr-6 grid h-64 w-44 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white/70 px-4 text-center"
            >
              <div v-if="file.status === 'loading'"><Loader :label="file.label" /></div>
              <div v-else class="flex items-center gap-2 text-sm text-red-700">
                <AlertCircle :size="19" class="shrink-0" /> {{ file.error }}
              </div>
            </div>

            <label
              class="ml-4 grid h-64 w-44 shrink-0 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-indigo-300 bg-white/40 px-5 text-center text-sm font-medium text-indigo-500 transition hover:border-indigo-500 hover:bg-white/70"
            >
              <span><UploadCloud :size="24" class="mx-auto mb-3" />Tambah atau jatuhkan PDF</span>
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
        <p class="mt-2 text-center text-xs text-slate-500">
          Seret halaman untuk mengubah urutan · Jatuhkan PDF di area ini untuk menambah file
        </p>
      </section>

      <div
        v-if="store.error"
        class="mx-auto mt-4 flex max-w-4xl items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
      >
        <AlertCircle :size="19" class="mt-0.5 shrink-0" />
        <p>{{ store.error }}</p>
      </div>
      <div class="mx-auto mt-4 max-w-4xl px-4 text-center text-xs text-slate-500">
        {{ store.outputCount }} file hasil · Klik ikon gunting untuk menambah atau menghapus titik
        pemisah. Seret halaman untuk mengatur urutan, termasuk antar-PDF.
      </div>
      <ProgressBar
        v-if="store.isProcessing"
        class="mx-auto mt-4 max-w-4xl px-4"
        :value="store.processProgress"
        label="Membuat file hasil..."
      />
    </template>
  </main>
  <PdfPreviewModal
    :open="previewOpen"
    :file="previewPage?.file"
    :page="previewPage?.number || 1"
    :rotation="previewPage?.rotation || 0"
    :title="previewPage ? `${previewPage.fileName} · Halaman ${previewPage.number}` : 'Preview PDF'"
    delete-label="Hapus halaman"
    @close="closePreview"
    @page-change="handlePreviewPageChange"
    @rotate="rotatePreview"
    @remove="removePreview"
  />
</template>
