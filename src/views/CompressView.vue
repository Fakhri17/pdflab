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
import { COMPRESS_LEVELS, useCompressStore } from '@/stores/useCompressStore'

const METHODS = {
  optimized: { icon: ShieldCheck, label: 'Gambar dioptimasi · teks tetap bisa diseleksi' },
  rasterized: { icon: ScanLine, label: 'Halaman dirender jadi gambar · teks tidak bisa diseleksi' },
  original: { icon: Sparkles, label: 'Sudah optimal · file asli dipertahankan' },
}

const store = useCompressStore()
const isDraggingFiles = ref(false)
const levelOptions = Object.entries(COMPRESS_LEVELS)
const hasResults = computed(() => store.completedFiles.length > 0)
const previewEntry = ref(null)
const previewFile = computed(() => previewEntry.value?.result?.blob || previewEntry.value?.file || null)
const previewTitle = computed(() =>
  previewEntry.value?.result ? `Hasil · ${previewEntry.value.name}` : previewEntry.value?.name || 'Preview PDF',
)
const compressLabel = computed(() =>
  store.isRecompress ? `Kompres ulang · ${COMPRESS_LEVELS[store.level].label}` : 'Compress PDF',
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
  if (stage === 'images') return total ? `Mengompres gambar ${done}/${total}` : 'Mengoptimasi struktur PDF'
  if (stage === 'render') return `Merender halaman ${done}/${total}`
  return 'Membaca PDF...'
}
function handleDrop(event) {
  event.preventDefault()
  isDraggingFiles.value = false
  handleFiles(event.dataTransfer?.files)
}
</script>

<template>
  <main
    class="min-h-[70vh]"
    @dragenter.prevent="isDraggingFiles = true"
    @dragover.prevent
    @dragleave.prevent="isDraggingFiles = false"
    @drop="handleDrop"
  >
    <template v-if="!store.hasFiles">
      <section class="mx-auto max-w-3xl px-4 py-12 text-center sm:py-16">
        <div class="mb-5 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
          <Zap :size="14" /> PDF TOOLKIT · COMPRESS
        </div>
        <h1 class="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
          Kompres PDF dengan <span class="text-indigo-600">lebih ringkas.</span>
        </h1>
        <p class="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-500 sm:text-lg">
          Kurangi ukuran PDF langsung di browser dengan memproses gambar di dalam setiap halaman.
        </p>
        <section class="mt-8 text-left">
          <UploadZone hint="File besar di atas 50 MB akan diberi peringatan · 100% client-side · File tidak pernah meninggalkan perangkat Anda" @files="handleFiles" />
          <div v-if="store.error" class="mt-4 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700" role="alert">
            <AlertCircle :size="19" class="mt-0.5 shrink-0" /> {{ store.error }}
          </div>
        </section>
      </section>
    </template>

    <template v-else>
      <section class="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur lg:px-8">
        <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <span class="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700"><Zap :size="17" /> Compress</span>
            <label class="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700">
              <Plus :size="17" /> Upload file lagi
              <input type="file" accept="application/pdf,.pdf" multiple class="hidden" @change="handleFiles($event.target.files, $event.target)" />
            </label>
            <button class="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50" title="Hapus semua file" :disabled="store.isProcessing" @click="store.reset"><Trash2 :size="18" /></button>
          </div>
          <button :disabled="!store.canCompress" class="inline-flex min-w-44 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50" @click="store.processCompress">
            <Loader v-if="store.isProcessing" label="Memproses..." class="text-white" />
            <template v-else-if="store.isRecompress">{{ compressLabel }} <RefreshCw :size="17" /></template>
            <template v-else>{{ compressLabel }} <Zap :size="17" /></template>
          </button>
        </div>
      </section>

      <section class="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <fieldset :disabled="store.isProcessing" class="mb-6">
          <legend class="mb-3 text-sm font-semibold text-slate-800">Level kompresi</legend>
          <div class="grid gap-3 sm:grid-cols-3">
            <label
              v-for="[key, option] in levelOptions"
              :key="key"
              class="cursor-pointer rounded-2xl border bg-white p-4 transition has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60"
              :class="store.level === key ? 'border-indigo-500 ring-2 ring-indigo-100' : 'border-slate-200 hover:border-indigo-300'"
            >
              <input v-model="store.level" type="radio" name="compress-level" :value="key" class="sr-only" />
              <div class="flex items-center justify-between gap-2">
                <span class="font-semibold" :class="store.level === key ? 'text-indigo-700' : 'text-slate-900'">{{ option.label }}</span>
                <CheckCircle2 v-if="store.level === key" :size="18" class="text-indigo-600" />
                <span v-else-if="key === 'medium'" class="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">Rekomendasi</span>
              </div>
              <p class="mt-1 text-sm text-slate-600">{{ option.description }}</p>
              <p class="mt-2 text-xs text-slate-400">{{ option.detail }}</p>
            </label>
          </div>
          <p v-if="store.isRecompress && !store.isProcessing" class="mt-3 flex items-center gap-2 text-sm text-indigo-700">
            <Info :size="16" class="shrink-0" /> Level berubah. Klik "{{ compressLabel }}" untuk menerapkan ke {{ store.pendingFiles.length }} file.
          </p>
        </fieldset>

        <div v-if="hasResults" class="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div class="rounded-2xl border border-slate-200 bg-white p-4">
            <p class="text-xs font-medium text-slate-500">File selesai</p>
            <p class="mt-1 text-xl font-bold text-slate-900">{{ store.completedFiles.length }}<span class="text-sm font-medium text-slate-400"> / {{ store.files.length }}</span></p>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-white p-4">
            <p class="text-xs font-medium text-slate-500">Ukuran asli</p>
            <p class="mt-1 text-xl font-bold text-slate-900">{{ formatSize(store.summary.originalSize) }}</p>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-white p-4">
            <p class="text-xs font-medium text-slate-500">Ukuran hasil</p>
            <p class="mt-1 text-xl font-bold text-slate-900">{{ formatSize(store.summary.resultSize) }}</p>
          </div>
          <div class="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <p class="text-xs font-medium text-emerald-700">Total hemat</p>
            <p class="mt-1 text-xl font-bold text-emerald-700">
              {{ store.summary.saved > 0 ? formatSize(store.summary.saved) : '0 KB' }}<span class="text-sm font-semibold"> · {{ store.summary.percent }}%</span>
            </p>
          </div>
        </div>

        <ProgressBar v-if="store.isProcessing" :value="store.processProgress" :label="`Memproses ${store.currentFileName}`" class="mb-6" />
        <div v-if="isDraggingFiles" class="mb-5 rounded-2xl border-2 border-dashed border-indigo-500 bg-indigo-50 p-8 text-center text-indigo-700"><UploadCloud :size="32" class="mx-auto mb-2" /><strong>Lepaskan PDF untuk menambah file</strong></div>

        <div class="space-y-4">
          <article v-for="entry in store.files" :key="entry.id" class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300">
            <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex min-w-0 items-center gap-3">
                <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><FileStack :size="21" /></span>
                <div class="min-w-0">
                  <h2 class="truncate font-semibold text-slate-900">{{ entry.name }}</h2>
                  <p class="text-sm text-slate-500">Ukuran asli: {{ formatSize(entry.size) }}</p>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <span v-if="entry.status === 'queued'" class="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">Siap diproses</span>
                <span v-else-if="entry.status === 'processing'" class="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700"><Loader label="Memproses..." /></span>
                <span v-else-if="entry.status === 'done'" class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"><CheckCircle2 :size="14" /> Selesai · {{ COMPRESS_LEVELS[entry.result.level].label }}</span>
                <span v-else class="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">Gagal</span>
                <button v-if="entry.status !== 'processing'" class="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600" :title="entry.result ? 'Preview hasil' : 'Preview file'" @click="previewEntry = entry"><Eye :size="17" /></button>
                <button v-if="!store.isProcessing" class="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" title="Hapus file" @click="store.removeFile(entry.id)"><Trash2 :size="17" /></button>
              </div>
            </div>
            <p v-if="entry.warning" class="mt-3 text-xs text-amber-700">⚠ {{ entry.warning }}</p>
            <ProgressBar v-if="entry.status === 'processing'" :value="entry.progress" :label="stageLabel(entry)" class="mt-4" />
            <p v-if="entry.status === 'error'" class="mt-3 flex items-center gap-2 text-sm text-red-700"><AlertCircle :size="17" /> {{ entry.error }}</p>

            <div v-if="entry.status === 'done'" class="mt-4 space-y-4 rounded-xl bg-slate-50 p-4 text-sm">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <p class="font-semibold text-slate-800">
                  {{ formatSize(entry.size) }} → <span class="text-emerald-700">{{ formatSize(entry.result.size) }}</span>
                </p>
                <span v-if="reduction(entry) > 0" class="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">−{{ reduction(entry) }}%</span>
                <span v-else class="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">Tidak berubah</span>
              </div>

              <div class="space-y-1.5">
                <div class="flex items-center gap-3 text-xs text-slate-500">
                  <span class="w-10 shrink-0">Asli</span>
                  <div class="h-2.5 flex-1 rounded-full bg-slate-300" />
                </div>
                <div class="flex items-center gap-3 text-xs text-slate-500">
                  <span class="w-10 shrink-0">Hasil</span>
                  <div class="h-2.5 flex-1 rounded-full bg-slate-200">
                    <div class="h-full rounded-full bg-emerald-500 transition-all duration-700" :style="{ width: resultWidth(entry) }" />
                  </div>
                </div>
              </div>

              <div class="flex flex-wrap gap-2 text-xs text-slate-600">
                <span class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1"><FileText :size="14" /> {{ entry.result.pageCount }} halaman</span>
                <span v-if="entry.result.imagesTotal" class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1"><Images :size="14" /> {{ entry.result.imagesCompressed }} dari {{ entry.result.imagesTotal }} gambar dikompres</span>
                <span class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1">
                  <component :is="METHODS[entry.result.method].icon" :size="14" /> {{ METHODS[entry.result.method].label }}
                </span>
              </div>

              <div class="flex flex-wrap justify-end gap-2">
                <button class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700" @click="previewEntry = entry"><Eye :size="15" /> Preview hasil</button>
                <button class="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700" @click="store.downloadResult(entry)"><Download :size="15" /> Download</button>
              </div>
            </div>
          </article>
        </div>
        <div v-if="store.completedFiles.length > 1 && !store.isProcessing" class="mt-6 flex justify-end"><button class="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800" @click="store.downloadAll"><Download :size="17" /> Download semua (ZIP)</button></div>
        <div v-if="store.error" class="mt-5 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700" role="alert"><AlertCircle :size="19" class="mt-0.5 shrink-0" /> {{ store.error }}</div>
      </section>
    </template>
  </main>
  <PdfPreviewModal
    :open="!!previewEntry"
    :file="previewFile"
    :title="previewTitle"
    :can-rotate="false"
    :can-delete="false"
    @close="previewEntry = null"
  />
</template>
