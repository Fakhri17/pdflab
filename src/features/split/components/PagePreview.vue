<script setup>
import { Copy, RotateCw, Scissors, Search, Trash2 } from '@lucide/vue'
import draggable from 'vuedraggable'

const props = defineProps({
  pages: { type: Array, default: () => [] },
  splittable: { type: Boolean, default: false },
  splitPoints: { type: Array, default: () => [] },
  vertical: { type: Boolean, default: false },
  grid: { type: Boolean, default: false },
})
const emit = defineEmits(['toggle-split', 'page-action', 'page-preview', 'drag-start', 'drag-end'])
const badgeClasses = [
  'bg-rose-100 text-rose-700',
  'bg-amber-100 text-amber-700',
  'bg-sky-100 text-sky-700',
  'bg-emerald-100 text-emerald-700',
  'bg-violet-100 text-violet-700',
]
</script>

<template>
  <draggable
    :list="props.pages"
    item-key="id"
    ghost-class="page-ghost"
    chosen-class="page-chosen"
    drag-class="page-dragging"
    handle=".page-drag-handle"
    :animation="200"
    :class="
      props.grid
        ? 'grid grid-cols-2 items-start gap-x-2 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7'
        : props.vertical
          ? 'flex flex-col items-center'
          : 'flex items-start'
    "
    @start="emit('drag-start')"
    @end="emit('drag-end')"
  >
    <template #item="{ element: page, index }">
      <div
        :class="
          props.grid || !props.vertical ? 'flex shrink-0 items-start' : 'flex flex-col items-center'
        "
      >
        <figure
          :class="props.vertical ? 'group w-44 shrink-0 sm:w-52' : 'group w-36 shrink-0 sm:w-40'"
        >
          <div
            class="page-drag-handle relative cursor-grab overflow-hidden rounded-sm border border-line bg-sheet p-1.5 active:cursor-grabbing"
            :title="`Seret halaman ${page.number} dari ${page.fileName} untuk mengubah urutan`"
          >
            <img
              :src="page.image"
              :alt="`Halaman ${page.number}`"
              class="aspect-3/4 w-full select-none object-contain transition-transform duration-200"
              :style="{ transform: `rotate(${page.rotation || 0}deg) scale(${page.zoom || 1})` }"
              loading="lazy"
              draggable="false"
            />
            <div
              class="absolute right-1.5 top-1.5 z-20 flex translate-y-1 items-center gap-0.5 rounded-md border border-line bg-sheet/95 p-0.5 text-ink/75 opacity-0 transition-all group-hover:translate-y-0 group-hover:opacity-100"
              @mousedown.stop
              @pointerdown.stop
              @click.stop
            >
              <button
                class="grid size-7 place-items-center rounded hover:bg-line/50 hover:text-ink"
                title="Lihat preview lebih jelas"
                @click="emit('page-preview', page)"
              >
                <Search :size="15" />
              </button>
              <button
                class="grid size-7 place-items-center rounded hover:bg-line/50 hover:text-ink"
                title="Putar 90°"
                @click="emit('page-action', 'rotate', page)"
              >
                <RotateCw :size="15" />
              </button>
              <button
                class="grid size-7 place-items-center rounded hover:bg-line/50 hover:text-ink"
                title="Duplikat halaman"
                @click="emit('page-action', 'duplicate', page)"
              >
                <Copy :size="15" />
              </button>
              <button
                class="grid size-7 place-items-center rounded text-accent hover:bg-accent/10"
                title="Hapus halaman"
                @click="emit('page-action', 'remove', page)"
              >
                <Trash2 :size="15" />
              </button>
            </div>

            <span
              class="pointer-events-none absolute inset-x-2 bottom-2 rounded-md bg-ink/80 px-2 py-1 text-center text-[11px] font-medium text-paper opacity-0 transition group-hover:opacity-100"
            >
              Seret untuk pindah
            </span>
          </div>
          <figcaption class="mt-2 text-center">
            <span
              class="block max-w-full truncate rounded-md px-2 py-1 text-xs font-medium"
              :class="badgeClasses[page.fileIndex % badgeClasses.length]"
              :title="page.fileName"
            >
              {{ page.fileName }}
            </span>
            <span class="mt-1 block text-xs text-muted">{{ index + 1 }}</span>
          </figcaption>
        </figure>

        <button
          v-if="props.splittable && index < props.pages.length - 1"
          :class="
            props.vertical
              ? 'split-button group relative flex h-9 w-52 shrink-0 items-center justify-center'
              : 'split-button group relative mx-3 flex h-64 w-8 shrink-0 items-center justify-center'
          "
          :title="
            props.splitPoints.includes(index + 1)
              ? `Hapus pemisah setelah halaman ${index + 1}`
              : `Pisahkan setelah halaman ${index + 1}`
          "
          @click.stop="emit('toggle-split', index + 1)"
        >
          <span
            :class="[
              props.vertical
                ? 'absolute inset-x-0 top-1/2 border-t transition'
                : 'absolute inset-y-0 left-1/2 border-l transition',
              props.splitPoints.includes(index + 1)
                ? 'border-solid border-ink'
                : 'border-dashed border-muted/40 group-hover:border-muted/40',
            ]"
          />
          <span
            class="relative grid size-7 place-items-center rounded-full transition"
            :class="
              props.splitPoints.includes(index + 1)
                ? 'bg-ink text-paper  '
                : 'border border-muted/40 bg-sheet text-ink/75 group-hover:border-ink group-hover:text-ink'
            "
          >
            <Scissors :size="15" :stroke-width="2.2" />
          </span>
        </button>
        <span
          v-else-if="index < props.pages.length - 1"
          :class="
            props.vertical
              ? 'mx-0 my-2 h-8 w-52 shrink-0 border-t border-dashed border-line'
              : 'mx-5 mt-0 h-64 shrink-0 border-l border-dashed border-line'
          "
          aria-hidden="true"
        />
      </div>
    </template>
  </draggable>
</template>

<style scoped>
:deep(.page-ghost) {
  width: 10rem;
  flex: 0 0 auto;
  opacity: 0.25;
}

:deep(.page-chosen) {
  cursor: grabbing;
}

:deep(.page-dragging) {
  opacity: 0.9;
  transform: rotate(1deg);
}
</style>
