<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  AlertCircle,
  ArrowRight,
  GripVertical,
  Plus,
  RotateCw,
  Trash2,
  UploadCloud,
} from '@lucide/vue'
import Draggable from 'vuedraggable'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import Loader from '@/components/shared/Loader.vue'
import ProgressBar from '@/components/shared/ProgressBar.vue'
import { IMAGE_PAGE_SIZES } from '@/composables/useImagesToPdf'
import { useImagesToPdfStore } from '@/stores/useImagesToPdfStore'
import { pluralize } from '@/utils/format'

const store = useImagesToPdfStore()
const pageSizes = Object.entries(IMAGE_PAGE_SIZES)
const marginOptions = [
  { value: 0, label: 'None' },
  { value: 6, label: 'Small (6 mm)' },
  { value: 12, label: 'Medium (12 mm)' },
  { value: 20, label: 'Large (20 mm)' },
]
const acceptedImages = 'image/png,image/jpeg,image/webp,image/avif,.png,.jpg,.jpeg,.webp,.avif'

function handleWorkspacePaste(event) {
  if (!store.hasFiles) return
  const target = event.target
  if (
    target &&
    (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
  ) {
    return
  }
  const images = Array.from(event.clipboardData?.files || []).filter(
    (file) =>
      /^image\/(png|jpeg|webp|avif)$/i.test(file.type) ||
      /\.(png|jpe?g|webp|avif)$/i.test(file.name),
  )
  if (!images.length) return
  event.preventDefault()
  handleFiles(images)
}

onMounted(() => window.addEventListener('paste', handleWorkspacePaste))
onUnmounted(() => {
  window.removeEventListener('paste', handleWorkspacePaste)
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
  <div :class="store.hasFiles ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFiles">
      <section class="mx-auto max-w-3xl">
        <h1 class="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          Images to PDF<span class="text-accent">.</span>
        </h1>
        <p class="mt-4 text-base leading-7 text-muted">
          Turn JPG, PNG, WebP, or AVIF photos into a single PDF.
        </p>
      </section>
      <section class="mx-auto mt-10 max-w-3xl">
        <UploadZone
          :accept="acceptedImages"
          upload-label="Choose images"
          drop-label="Drop or paste images here"
          hint="JPG, PNG, WebP, AVIF · Max 20 MB per file · Paste screenshots with Ctrl+V"
          @files="handleFiles"
        />
        <div
          v-if="store.error"
          class="mt-4 flex items-start gap-3 rounded-md border border-accent/30 bg-accent/5 p-4 text-left text-sm text-accent"
          role="alert"
        >
          <AlertCircle :size="19" class="mt-0.5 shrink-0" />
          <p>{{ store.error }}</p>
        </div>
      </section>
      <ToolSeoSection tool="images-to-pdf" />
    </template>

    <template v-else>
      <section
        class="sticky top-[57px] z-20 border-b border-line bg-paper px-4 py-3 lg:px-8"
      >
        <div
          class="mx-auto flex max-w-[1600px] flex-col gap-3 xl:flex-row xl:items-center xl:justify-between"
        >
          <div class="flex flex-wrap items-center gap-2">
            <span class="mr-2 font-display text-2xl leading-none">Images to PDF</span
            ><label
              class="inline-flex cursor-pointer items-center gap-2 rounded-md border border-line bg-sheet px-3 py-2 text-sm font-medium text-ink/80 transition hover:border-muted/40 hover:text-ink"
              ><Plus :size="17" /> Add images<input
                type="file"
                :accept="acceptedImages"
                multiple
                class="hidden"
                @change="handleFiles($event.target.files)" /></label
            ><button
              class="inline-flex items-center gap-2 rounded-md border border-line bg-sheet px-3 py-2 text-sm font-medium text-ink/80"
              title="Rotate all images"
              @click="store.rotateAll"
            >
              <RotateCw :size="17" /> Rotate all</button
            ><button
              class="rounded-md border border-line p-2 text-muted transition hover:border-accent/40 hover:bg-accent/10 hover:text-accent"
              title="Remove all images"
              @click="store.reset"
            >
              <Trash2 :size="18" />
            </button>
          </div>
          <div class="flex flex-col gap-3 lg:flex-row lg:items-center">
            <label class="flex items-center gap-2 text-sm text-ink/75"
              >Page size<select
                v-model="store.pageSize"
                class="h-10 rounded-md border border-line bg-sheet px-3 text-sm font-medium text-ink/80 outline-none focus:border-ink"
              >
                <option v-for="[key, item] in pageSizes" :key="key" :value="key">
                  {{ item.label }}
                </option>
              </select></label
            >
            <label
              v-if="store.pageSize !== 'fit'"
              class="flex items-center gap-2 text-sm text-ink/75"
              >Orientation<select
                v-model="store.orientation"
                class="h-10 rounded-md border border-line bg-sheet px-3 text-sm font-medium text-ink/80 outline-none focus:border-ink"
              >
                <option value="auto">Auto per image</option>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select></label
            >
            <label
              v-if="store.pageSize !== 'fit'"
              class="flex items-center gap-2 text-sm text-ink/75"
              >Margin<select
                v-model.number="store.marginMm"
                class="h-10 rounded-md border border-line bg-sheet px-3 text-sm font-medium text-ink/80 outline-none focus:border-ink"
              >
                <option v-for="option in marginOptions" :key="option.value" :value="option.value">
                  {{ option.label }}
                </option>
              </select></label
            >
            <label class="flex items-center gap-2 text-sm text-ink/75"
              >Output name<input
                :value="store.outputName.replace(/\.pdf$/i, '')"
                class="h-10 w-36 rounded-md border border-line px-3 text-sm font-medium outline-none focus:border-ink"
                @change="store.setOutputName($event.target.value)"
            /></label>
            <button
              :disabled="!store.canGenerate || store.isProcessing"
              class="inline-flex min-w-44 items-center justify-center gap-2 rounded-md bg-ink px-6 py-2.5 text-sm font-semibold text-paper transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
              @click="store.generatePdf"
            >
              <Loader
                v-if="store.isProcessing"
                label="Creating PDF..."
                class="text-paper"
              /><template v-else>Create PDF <ArrowRight :size="17" /></template>
            </button>
          </div>
        </div>
      </section>
      <ProgressBar
        v-if="store.isProcessing"
        class="mx-auto mt-4 max-w-4xl px-4"
        :value="store.processProgress"
        label="Creating PDF..."
      />
      <section
        class="relative min-h-[62vh] bg-line/25 px-4 py-8 sm:px-6 lg:px-8"
        @dragenter="handleDragEnter"
        @dragover.prevent
        @dragleave="handleDragLeave"
        @drop="handleDrop"
      >
        <div
          v-if="isDraggingFiles"
          class="pointer-events-none absolute inset-4 z-30 grid place-items-center rounded-md border border-dashed border-ink bg-paper/90 text-center text-accent"
        >
          <div>
            <UploadCloud :size="36" class="mx-auto mb-3" />
            <p class="font-semibold">Drop images to add them</p>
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
                class="group relative overflow-hidden rounded-md border border-line bg-sheet"
              >
                <div
                  class="absolute left-3 top-3 z-10 grid size-7 place-items-center rounded-md bg-sheet/95 text-xs font-semibold text-muted"
                >
                  {{ index + 1 }}
                </div>
                <div class="absolute right-3 top-3 z-10 flex gap-1">
                  <button
                    class="rounded-md bg-sheet/95 p-1.5 text-muted hover:bg-line/50 hover:text-ink"
                    title="Rotate image 90°"
                    @click="rotateImage(file.id)"
                  >
                    <RotateCw :size="16" /></button
                  ><button
                    class="rounded-md bg-sheet/95 p-1.5 text-muted hover:bg-accent/10 hover:text-accent"
                    title="Remove image"
                    @click="store.removeFile(file.id)"
                  >
                    <Trash2 :size="16" />
                  </button>
                </div>
                <div
                  class="drag-handle flex h-64 cursor-grab items-center justify-center bg-line/30 p-4 active:cursor-grabbing"
                >
                  <Loader v-if="file.status === 'loading'" label="Reading image..." />
                  <div
                    v-else-if="file.status === 'error'"
                    class="flex max-w-[80%] items-center gap-2 text-center text-sm text-accent"
                  >
                    <AlertCircle :size="19" class="shrink-0" />{{ file.error }}
                  </div>
                  <img
                    v-else
                    :src="file.thumbnail"
                    :alt="`Preview ${file.name}`"
                    class="max-h-full max-w-full object-contain transition-transform duration-200"
                    :style="{ transform: 'rotate(' + file.rotation + 'deg)' }"
                  />
                </div>
                <div class="border-t border-line p-4">
                  <div class="flex items-start gap-2">
                    <GripVertical
                      :size="18"
                      class="drag-handle mt-0.5 shrink-0 cursor-grab text-muted"
                    />
                    <div class="min-w-0">
                      <h2 class="truncate text-sm font-semibold text-ink" :title="file.name">
                        {{ file.name }}
                      </h2>
                      <p class="mt-1 text-xs text-muted">
                        {{ file.width }} × {{ file.height }} px · {{ formatSize(file.size) }}
                      </p>
                    </div>
                  </div>
                </div>
              </article></template
            ><template #footer
              ><label
                class="grid min-h-80 cursor-pointer place-items-center rounded-md border border-dashed border-muted/40 bg-sheet/40 px-5 text-center text-sm font-medium text-accent transition hover:border-ink hover:bg-sheet/70"
                ><span><UploadCloud :size="28" class="mx-auto mb-3" />Add images</span
                ><input
                  type="file"
                  :accept="acceptedImages"
                  multiple
                  class="hidden"
                  @change="handleFiles($event.target.files)" /></label></template
          ></Draggable>
          <p class="mt-7 text-center text-sm text-muted">
            Drag to reorder · Paste more images anytime with Ctrl+V.
          </p>
        </div>
      </section>
      <div
        v-if="store.error"
        class="mx-auto mt-4 flex max-w-4xl items-start gap-3 rounded-md border border-accent/30 bg-accent/5 p-4 text-sm text-accent"
        role="alert"
      >
        <AlertCircle :size="19" class="mt-0.5 shrink-0" />
        <p>{{ store.error }}</p>
      </div>
      <p class="mx-auto mt-4 max-w-4xl px-4 text-center text-sm text-muted">
        {{ pluralize(readyCount, 'image') }} · {{ pluralize(readyCount, 'page') }}
      </p>
    </template>
  </div>
</template>

<style scoped>
.image-ghost {
  opacity: 0.35;
  border: 2px dashed var(--color-accent);
}
.image-chosen {
  box-shadow: 0 12px 30px rgb(22 21 19 / 0.12);
}
</style>
