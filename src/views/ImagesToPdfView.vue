<script setup>
import { computed, onUnmounted, ref } from 'vue'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileImage,
  GripVertical,
  Plus,
  RotateCw,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from '@lucide/vue'
import Draggable from 'vuedraggable'
import UploadZone from '@/components/shared/UploadZone.vue'
import Loader from '@/components/shared/Loader.vue'
import ProgressBar from '@/components/shared/ProgressBar.vue'
import { useImagesToPdfStore } from '@/stores/useImagesToPdfStore'

const store = useImagesToPdfStore()

onUnmounted(() => {
  store.reset()
})
const isDraggingFiles = ref(false)
const dragDepth = ref(0)
const readyCount = computed(() => store.readyFiles.length)

function handleFiles(fileList) {
  store.addFiles(fileList)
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

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function rotateImage(id) {
  store.rotateFile(id)
}
</script>

<template>
  <main :class="store.hasFiles ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFiles">
      <section class="mx-auto max-w-3xl text-center">
        <div
          class="mb-5 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700"
        >
          <FileImage :size="14" /> PDF TOOLKIT · IMAGES TO PDF
        </div>
        <h1 class="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
          Ubah gambar menjadi <span class="text-indigo-600">PDF.</span>
        </h1>
        <p class="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-500 sm:text-lg">
          Gabungkan PNG dan JPEG menjadi PDF, atur urutannya, dan pilih ukuran halaman langsung di
          browser.
        </p>
      </section>
      <section class="mx-auto mt-10 max-w-3xl">
        <UploadZone
          accept="image/png,image/jpeg,.png,.jpg,.jpeg"
          upload-label="Pilih gambar"
          drop-label="Tarik dan lepas gambar di sini"
          @files="handleFiles"
        />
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
            <ShieldCheck :size="16" class="text-emerald-500" /> 100% client-side
          </div>
          <div class="flex items-center justify-center gap-2">
            <CheckCircle2 :size="16" class="text-emerald-500" /> PNG, JPEG, JPG
          </div>
          <div class="flex items-center justify-center gap-2">
            <CheckCircle2 :size="16" class="text-emerald-500" /> Urutan dapat diatur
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
              ><FileImage :size="17" /> Images to PDF</span
            ><label
              class="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
              ><Plus :size="17" /> Upload gambar lagi<input
                type="file"
                accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                multiple
                class="hidden"
                @change="handleFiles($event.target.files)" /></label
            ><button
              class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700"
              title="Putar semua gambar"
              @click="store.rotateAll"
            >
              <RotateCw :size="17" /> Putar semua</button
            ><button
              class="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              title="Hapus semua gambar"
              @click="store.reset"
            >
              <Trash2 :size="18" />
            </button>
          </div>
          <div class="flex flex-col gap-3 lg:flex-row lg:items-center">
            <label class="flex items-center gap-2 text-sm text-slate-600"
              >Ukuran halaman<select
                v-model="store.pageSize"
                class="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none focus:border-indigo-400"
              >
                <option value="fit">Fit to image</option>
                <option value="a4">A4</option>
              </select></label
            >
            <label
              v-if="store.pageSize === 'a4'"
              class="flex items-center gap-2 text-sm text-slate-600"
              >Orientasi<select
                v-model="store.orientation"
                class="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none focus:border-indigo-400"
              >
                <option value="auto">Auto per gambar</option>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select></label
            >
            <label class="flex items-center gap-2 text-sm text-slate-600"
              >Nama hasil<input
                :value="store.outputName.replace(/\.pdf$/i, '')"
                class="h-10 w-36 rounded-lg border border-slate-200 px-3 text-sm font-medium outline-none focus:border-indigo-400"
                @change="store.setOutputName($event.target.value)"
            /></label>
            <button
              :disabled="!store.canGenerate || store.isProcessing"
              class="inline-flex min-w-44 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              @click="store.generatePdf"
            >
              <Loader
                v-if="store.isProcessing"
                label="Membuat PDF..."
                class="text-white"
              /><template v-else>Buat PDF <ArrowRight :size="17" /></template>
            </button>
          </div>
        </div>
      </section>
      <ProgressBar
        v-if="store.isProcessing"
        class="mx-auto mt-4 max-w-4xl px-4"
        :value="store.processProgress"
        label="Membuat PDF..."
      />
      <section
        class="relative min-h-[62vh] bg-indigo-50/45 px-4 py-8 sm:px-6 lg:px-8"
        @dragenter="handleDragEnter"
        @dragover.prevent
        @dragleave="handleDragLeave"
        @drop="handleDrop"
      >
        <div
          v-if="isDraggingFiles"
          class="pointer-events-none absolute inset-4 z-30 grid place-items-center rounded-2xl border-2 border-dashed border-indigo-500 bg-indigo-50/90 text-center text-indigo-700 backdrop-blur-sm"
        >
          <div>
            <UploadCloud :size="36" class="mx-auto mb-3" />
            <p class="font-semibold">Lepaskan gambar untuk menambah file</p>
          </div>
        </div>
        <div class="mx-auto max-w-6xl">
          <Draggable
            v-model="store.files"
            item-key="id"
            handle=".drag-handle"
            ghost-class="image-ghost"
            chosen-class="image-chosen"
            class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            :animation="220"
            ><template #item="{ element: file, index }"
              ><article
                class="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div
                  class="absolute left-3 top-3 z-10 grid size-7 place-items-center rounded-lg bg-white/95 text-xs font-bold text-slate-500 shadow-sm"
                >
                  {{ index + 1 }}
                </div>
                <div class="absolute right-3 top-3 z-10 flex gap-1">
                  <button
                    class="rounded-lg bg-white/95 p-1.5 text-slate-400 shadow-sm hover:bg-indigo-50 hover:text-indigo-600"
                    title="Putar gambar 90 derajat"
                    @click="rotateImage(file.id)"
                  >
                    <RotateCw :size="16" /></button
                  ><button
                    class="rounded-lg bg-white/95 p-1.5 text-slate-400 shadow-sm hover:bg-red-50 hover:text-red-600"
                    title="Hapus gambar"
                    @click="store.removeFile(file.id)"
                  >
                    <Trash2 :size="16" />
                  </button>
                </div>
                <div
                  class="drag-handle flex h-64 cursor-grab items-center justify-center bg-slate-100/70 p-4 active:cursor-grabbing"
                >
                  <Loader v-if="file.status === 'loading'" label="Membaca gambar..." />
                  <div
                    v-else-if="file.status === 'error'"
                    class="flex max-w-[80%] items-center gap-2 text-center text-sm text-red-700"
                  >
                    <AlertCircle :size="19" class="shrink-0" />{{ file.error }}
                  </div>
                  <img
                    v-else
                    :src="file.thumbnail"
                    :alt="`Preview ${file.name}`"
                    class="max-h-full max-w-full object-contain drop-shadow-sm transition-transform duration-200"
                    :style="{ transform: 'rotate(' + file.rotation + 'deg)' }"
                  />
                </div>
                <div class="border-t border-slate-100 p-4">
                  <div class="flex items-start gap-2">
                    <GripVertical
                      :size="18"
                      class="drag-handle mt-0.5 shrink-0 cursor-grab text-slate-400"
                    />
                    <div class="min-w-0">
                      <h2 class="truncate text-sm font-semibold text-slate-800" :title="file.name">
                        {{ file.name }}
                      </h2>
                      <p class="mt-1 text-xs text-slate-500">
                        {{ file.width }} × {{ file.height }} px · {{ formatSize(file.size) }}
                      </p>
                    </div>
                  </div>
                </div>
              </article></template
            ><template #footer
              ><label
                class="grid min-h-80 cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-indigo-300 bg-white/40 px-5 text-center text-sm font-medium text-indigo-500 transition hover:border-indigo-500 hover:bg-white/70"
                ><span><UploadCloud :size="28" class="mx-auto mb-3" />Upload gambar lagi</span
                ><input
                  type="file"
                  accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                  multiple
                  class="hidden"
                  @change="handleFiles($event.target.files)" /></label></template
          ></Draggable>
          <p class="mt-7 text-center text-sm text-slate-500">
            Seret kartu untuk menentukan urutan halaman PDF.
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
      <p class="mx-auto mt-4 max-w-4xl px-4 text-center text-sm text-slate-500">
        {{ readyCount }} gambar siap menjadi {{ readyCount }} halaman PDF.
      </p>
    </template>
  </main>
</template>

<style scoped>
.image-ghost {
  opacity: 0.35;
  border: 2px dashed rgb(99 102 241);
}
.image-chosen {
  box-shadow: 0 12px 30px rgb(99 102 241 / 0.18);
}
</style>
