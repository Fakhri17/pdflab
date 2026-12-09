<script setup>
import { computed, onUnmounted, ref } from 'vue'
import {
  AlertCircle,
  ArrowRight,
  GripVertical,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Trash2,
  Undo2,
} from '@lucide/vue'
import Draggable from 'vuedraggable'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import Loader from '@/components/shared/Loader.vue'
import ProgressBar from '@/components/shared/ProgressBar.vue'
import PdfPreviewModal from '@/components/shared/PdfPreviewModal.vue'
import { useOrganizeStore } from '@/stores/useOrganizeStore'
import { useReceiveHandoff } from '@/composables/useToolHandoff'
import { pluralize } from '@/utils/format'

const store = useOrganizeStore()
useReceiveHandoff(store.addFile)

onUnmounted(() => {
  store.reset()
})
const pageLabel = computed(() => `${store.activePageCount} of ${pluralize(store.pageCount, 'page')} active`)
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
</script>

<template>
  <div :class="store.hasFile ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFile">
      <section class="mx-auto max-w-3xl">
        <h1 class="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          Organize PDF<span class="text-accent">.</span>
        </h1>
        <p class="mt-4 text-base leading-7 text-muted">
          Rotate, delete, or rearrange pages however you like.
        </p>
      </section>

      <section class="mx-auto mt-10 max-w-3xl">
        <UploadZone :multiple="false" @files="handleFiles" />
        <div
          v-if="store.error"
          class="mt-4 flex items-start gap-3 rounded-md border border-accent/30 bg-accent/5 p-4 text-left text-sm text-accent"
          role="alert"
        >
          <AlertCircle :size="19" class="mt-0.5 shrink-0" />
          <p>{{ store.error }}</p>
        </div>
      </section>
      <ToolSeoSection tool="organize" />
    </template>

    <template v-else>
      <section
        class="sticky top-[57px] z-20 border-b border-line bg-paper px-4 py-3 lg:px-8"
      >
        <div
          class="mx-auto flex max-w-[1600px] flex-col gap-3 xl:flex-row xl:items-center xl:justify-between"
        >
          <div class="flex flex-wrap items-center gap-2">
            <span class="mr-2 font-display text-2xl leading-none">Organize</span>
            <label
              class="inline-flex cursor-pointer items-center gap-2 rounded-md border border-line bg-sheet px-3 py-2 text-sm font-medium text-ink/80 transition hover:border-muted/40 hover:text-ink"
            >
              <Plus :size="17" /> Change PDF
              <input
                type="file"
                accept="application/pdf,.pdf"
                class="hidden"
                @change="handleFiles($event.target.files, $event.target)"
              />
            </label>
            <button
              class="rounded-md border border-line p-2 text-muted transition hover:border-accent/40 hover:bg-accent/10 hover:text-accent"
              title="Remove file"
              @click="store.reset"
            >
              <Trash2 :size="18" />
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              class="inline-flex items-center gap-2 rounded-md border border-line bg-sheet px-3 py-2 text-sm font-medium text-ink/80 transition hover:border-muted/40 hover:text-ink"
              @click="store.rotateAll"
            >
              <RotateCw :size="17" /> Rotate All
            </button>
            <button
              :disabled="!store.hasChanges"
              class="inline-flex items-center gap-2 rounded-md border border-line bg-sheet px-3 py-2 text-sm font-medium text-ink/80 transition hover:border-muted/40 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
              @click="store.resetChanges"
            >
              <RotateCcw :size="17" /> Reset
            </button>
            <label class="hidden items-center gap-2 text-sm text-ink/75 2xl:flex">
              Output name
              <input
                :value="store.outputName.replace(/\.pdf$/i, '')"
                class="h-10 w-48 rounded-md border border-line px-3 text-sm font-medium outline-none focus:border-ink"
                @change="store.setOutputName($event.target.value)"
              />
            </label>
            <button
              :disabled="!store.canProcess || store.isProcessing"
              class="inline-flex min-w-44 items-center justify-center gap-2 rounded-md bg-ink px-5 py-2.5 text-sm font-semibold text-paper transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
              @click="store.processOrganize"
            >
              <Loader v-if="store.isProcessing" label="Saving..." class="text-paper" />
              <template v-else>Save PDF <ArrowRight :size="17" /></template>
            </button>
          </div>
        </div>
      </section>

      <ProgressBar
        v-if="store.isLoading"
        class="mx-auto mt-4 max-w-4xl px-4"
        :value="store.renderProgress"
        label="Preparing PDF preview..."
      />

      <section class="min-h-[62vh] bg-line/25 px-4 py-8 sm:px-6 lg:px-8">
        <div class="mx-auto max-w-[1600px]">
          <div class="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <p class="text-sm text-muted">Drag to reorder.</p>
            <span
              class="font-mono text-sm text-muted"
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
                class="group relative overflow-hidden rounded-md border bg-sheet"
                :class="page.deleted ? 'border-muted/40 opacity-55' : 'border-line'"
              >
                <div
                  class="absolute left-3 top-3 z-10 grid size-7 place-items-center rounded-md bg-sheet/95 text-xs font-semibold text-ink/75"
                >
                  {{ index + 1 }}
                </div>
                <div
                  class="absolute right-3 top-3 z-10 flex gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100"
                >
                  <button
                    class="rounded-md bg-sheet/95 p-1.5 text-muted transition hover:bg-line/50 hover:text-ink"
                    title="View larger preview"
                    @mousedown.stop
                    @click.stop="openPreview(page)"
                  >
                    <Search :size="16" />
                  </button>
                  <button
                    class="rounded-md bg-sheet/95 p-1.5 text-muted transition hover:bg-line/50 hover:text-ink"
                    title="Rotate 90°"
                    @click="store.rotatePage(page.id)"
                  >
                    <RotateCw :size="16" />
                  </button>
                  <button
                    class="rounded-md bg-sheet/95 p-1.5 text-muted transition hover:bg-emerald-50 hover:text-emerald-700"
                    :title="page.deleted ? 'Restore page' : 'Delete page'"
                    @click="store.toggleDeleted(page.id)"
                  >
                    <Undo2 v-if="page.deleted" :size="16" /><Trash2 v-else :size="16" />
                  </button>
                </div>
                <div
                  class="drag-handle flex h-56 cursor-grab items-center justify-center overflow-hidden bg-line/30 p-3 active:cursor-grabbing sm:h-64"
                >
                  <img
                    :src="page.image"
                    :alt="`Preview of page ${page.number}`"
                    class="max-h-full max-w-full object-contain transition-transform duration-200"
                    :style="{ transform: `rotate(${page.rotation}deg)` }"
                  />
                  <span
                    v-if="page.deleted"
                    class="absolute inset-x-3 bottom-3 rounded-md bg-ink/80 px-2 py-1 text-center text-[11px] font-semibold text-paper"
                    >Deleted</span
                  >
                </div>
                <div class="flex items-center justify-between border-t border-line p-3">
                  <span class="text-xs font-semibold text-muted"
                    >Page {{ page.number }}</span
                  >
                  <GripVertical :size="17" class="drag-handle cursor-grab text-muted" />
                </div>
              </article>
            </template>
          </Draggable>

          <p v-if="store.deletedPages.length" class="mt-5 text-center text-sm text-muted">
            {{ pluralize(store.deletedPages.length, 'page') }} will be deleted.
          </p>
          <p v-if="store.warning" class="mt-3 text-center text-xs text-amber-600">
            {{ store.warning }}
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
      <ProgressBar
        v-if="store.isProcessing"
        class="mx-auto mt-4 max-w-4xl px-4"
        :value="store.processProgress"
        label="Creating new PDF..."
      />
    </template>
  </div>
  <PdfPreviewModal
    :open="previewOpen"
    :file="store.file"
    :page="previewPage?.number || 1"
    :rotation="previewPage?.rotation || 0"
    :can-delete="!previewPage?.deleted"
    :title="previewPage ? `Page ${previewPage.number}` : 'Preview PDF'"
    delete-label="Delete page"
    @close="closePreview"
    @page-change="handlePreviewPageChange"
    @rotate="rotatePreview"
    @remove="removePreview"
  />
</template>

<style scoped>
.organize-ghost {
  opacity: 0.35;
  border: 2px dashed var(--color-accent);
}
.organize-chosen {
  box-shadow: 0 12px 30px rgb(22 21 19 / 0.12);
}
</style>
