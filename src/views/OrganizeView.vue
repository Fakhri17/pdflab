<script setup>
import { computed, onUnmounted, ref } from 'vue'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileStack,
  GripVertical,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  ShieldCheck,
  Trash2,
  Undo2,
} from '@lucide/vue'
import Draggable from 'vuedraggable'
import UploadZone from '@/components/shared/UploadZone.vue'
import Loader from '@/components/shared/Loader.vue'
import ProgressBar from '@/components/shared/ProgressBar.vue'
import PdfPreviewModal from '@/components/shared/PdfPreviewModal.vue'
import { useOrganizeStore } from '@/stores/useOrganizeStore'

const store = useOrganizeStore()

onUnmounted(() => {
  store.reset()
})
const pageLabel = computed(() => `${store.activePageCount} dari ${store.pageCount} halaman aktif`)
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
  const nextPage = store.pages.find((page) => page.number === pageNumber)
  if (nextPage) previewPage.value = nextPage
}
function rotatePreview() {
  if (previewPage.value) store.rotatePage(previewPage.value.id)
}
function removePreview() {
  if (previewPage.value && !previewPage.value.deleted) store.toggleDeleted(previewPage.value.id)
}

function handleFiles(fileList, input) {
  store.addFile(fileList)
  if (input) input.value = ''
}

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
</script>

<template>
  <main :class="store.hasFile ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFile">
      <section class="mx-auto max-w-3xl text-center">
        <div
          class="mb-5 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700"
        >
          <FileStack :size="14" /> PDF TOOLKIT · ORGANIZE
        </div>
        <h1 class="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
          Atur halaman PDF dengan <span class="text-indigo-600">lebih mudah.</span>
        </h1>
        <p class="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-500 sm:text-lg">
          Putar, hapus, dan susun ulang halaman dalam satu dokumen. Semua proses tetap berjalan
          privat di browser.
        </p>
      </section>

      <section class="mx-auto mt-10 max-w-3xl">
        <UploadZone :multiple="false" @files="handleFiles" />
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
            <CheckCircle2 :size="16" class="text-emerald-500" /> Rotate, delete, reorder
          </div>
          <div class="flex items-center justify-center gap-2">
            <CheckCircle2 :size="16" class="text-emerald-500" /> Satu file PDF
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
              ><FileStack :size="17" /> Organize</span
            >
            <label
              class="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
            >
              <Plus :size="17" /> Ganti PDF
              <input
                type="file"
                accept="application/pdf,.pdf"
                class="hidden"
                @change="handleFiles($event.target.files, $event.target)"
              />
            </label>
            <button
              class="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              title="Hapus file"
              @click="store.reset"
            >
              <Trash2 :size="18" />
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
              @click="store.rotateAll"
            >
              <RotateCw :size="17" /> Rotate All
            </button>
            <button
              :disabled="!store.hasChanges"
              class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
              @click="store.resetChanges"
            >
              <RotateCcw :size="17" /> Reset
            </button>
            <label class="hidden items-center gap-2 text-sm text-slate-600 2xl:flex">
              Nama hasil
              <input
                :value="store.outputName.replace(/\.pdf$/i, '')"
                class="h-10 w-48 rounded-lg border border-slate-200 px-3 text-sm font-medium outline-none focus:border-indigo-400"
                @change="store.setOutputName($event.target.value)"
              />
            </label>
            <button
              :disabled="!store.canProcess || store.isProcessing"
              class="inline-flex min-w-44 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              @click="store.processOrganize"
            >
              <Loader v-if="store.isProcessing" label="Menyimpan..." class="text-white" />
              <template v-else>Simpan PDF <ArrowRight :size="17" /></template>
            </button>
          </div>
        </div>
      </section>

      <ProgressBar
        v-if="store.isLoading"
        class="mx-auto mt-4 max-w-4xl px-4"
        :value="store.renderProgress"
        label="Menyiapkan preview PDF..."
      />

      <section class="min-h-[62vh] bg-indigo-50/45 px-4 py-8 sm:px-6 lg:px-8">
        <div class="mx-auto max-w-[1600px]">
          <div class="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 class="text-lg font-bold text-slate-900">Halaman PDF</h2>
              <p class="text-sm text-slate-500">Seret thumbnail untuk mengubah urutan.</p>
            </div>
            <span
              class="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-indigo-700 shadow-sm"
              >{{ pageLabel }}</span
            >
          </div>

          <Draggable
            v-model="store.pages"
            item-key="id"
            handle=".drag-handle"
            ghost-class="organize-ghost"
            chosen-class="organize-chosen"
            class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7"
            :animation="220"
          >
            <template #item="{ element: page, index }">
              <article
                class="group relative overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                :class="page.deleted ? 'border-slate-300 opacity-55' : 'border-slate-200'"
              >
                <div
                  class="absolute left-3 top-3 z-10 grid size-7 place-items-center rounded-lg bg-white/95 text-xs font-bold text-slate-600 shadow-sm"
                >
                  {{ index + 1 }}
                </div>
                <div
                  class="absolute right-3 top-3 z-10 flex gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100"
                >
                  <button
                    class="rounded-lg bg-white/95 p-1.5 text-slate-500 shadow-sm transition hover:bg-indigo-50 hover:text-indigo-700"
                    title="Lihat preview lebih jelas"
                    @mousedown.stop
                    @click.stop="openPreview(page)"
                  >
                    <Search :size="16" />
                  </button>
                  <button
                    class="rounded-lg bg-white/95 p-1.5 text-slate-500 shadow-sm transition hover:bg-indigo-50 hover:text-indigo-700"
                    title="Putar 90 derajat"
                    @click="store.rotatePage(page.id)"
                  >
                    <RotateCw :size="16" />
                  </button>
                  <button
                    class="rounded-lg bg-white/95 p-1.5 text-slate-500 shadow-sm transition hover:bg-emerald-50 hover:text-emerald-700"
                    :title="page.deleted ? 'Pulihkan halaman' : 'Hapus halaman'"
                    @click="store.toggleDeleted(page.id)"
                  >
                    <Undo2 v-if="page.deleted" :size="16" /><Trash2 v-else :size="16" />
                  </button>
                </div>
                <div
                  class="drag-handle flex h-56 cursor-grab items-center justify-center overflow-hidden bg-slate-100/70 p-3 active:cursor-grabbing sm:h-64"
                >
                  <img
                    :src="page.image"
                    :alt="`Preview halaman ${page.number}`"
                    class="max-h-full max-w-full object-contain drop-shadow-sm transition-transform duration-200"
                    :style="{ transform: `rotate(${page.rotation}deg)` }"
                  />
                  <span
                    v-if="page.deleted"
                    class="absolute inset-x-3 bottom-3 rounded-lg bg-slate-900/75 px-2 py-1 text-center text-[11px] font-semibold text-white"
                    >Dihapus · klik restore</span
                  >
                </div>
                <div class="flex items-center justify-between border-t border-slate-100 p-3">
                  <span class="text-xs font-semibold text-slate-500"
                    >Halaman {{ page.number }}</span
                  >
                  <GripVertical :size="17" class="drag-handle cursor-grab text-slate-400" />
                </div>
              </article>
            </template>
          </Draggable>

          <p v-if="store.deletedPages.length" class="mt-5 text-center text-sm text-slate-500">
            {{ store.deletedPages.length }} halaman ditandai untuk dihapus. Gunakan tombol restore
            pada thumbnail untuk membatalkan.
          </p>
          <p v-if="store.warning" class="mt-3 text-center text-xs text-amber-600">
            {{ store.warning }}
          </p>
        </div>
      </section>

      <div
        v-if="store.error"
        class="mx-auto mt-4 flex max-w-4xl items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
        role="alert"
      >
        <AlertCircle :size="19" class="mt-0.5 shrink-0" />
        <p>{{ store.error }}</p>
      </div>
      <ProgressBar
        v-if="store.isProcessing"
        class="mx-auto mt-4 max-w-4xl px-4"
        :value="store.processProgress"
        label="Membuat PDF baru..."
      />
      <p class="mx-auto mt-4 max-w-4xl px-4 text-center text-sm text-slate-500">
        {{ formatSize(store.file.size) }} · Hanya struktur halaman yang diubah, bukan isi PDF.
      </p>
    </template>
  </main>
  <PdfPreviewModal
    :open="previewOpen"
    :file="store.file"
    :page="previewPage?.number || 1"
    :rotation="previewPage?.rotation || 0"
    :can-delete="!previewPage?.deleted"
    :title="previewPage ? `Halaman ${previewPage.number}` : 'Preview PDF'"
    delete-label="Hapus halaman"
    @close="closePreview"
    @page-change="handlePreviewPageChange"
    @rotate="rotatePreview"
    @remove="removePreview"
  />
</template>

<style scoped>
.organize-ghost {
  opacity: 0.35;
  border: 2px dashed rgb(99 102 241);
}
.organize-chosen {
  box-shadow: 0 12px 30px rgb(99 102 241 / 0.2);
}
</style>
