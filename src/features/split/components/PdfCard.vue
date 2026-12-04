<script setup>
import { FileText, Trash2 } from '@lucide/vue'
import Loader from '@/components/shared/Loader.vue'
import PagePreview from './PagePreview.vue'
import { formatFileSize, pluralize } from '@/utils/format'

defineProps({ file: { type: Object, required: true } })
const emit = defineEmits(['remove', 'update-range'])
</script>

<template>
  <article class="overflow-hidden rounded-md border border-line bg-sheet">
    <div class="flex flex-wrap items-start justify-between gap-4 border-b border-line p-5">
      <div class="flex min-w-0 items-start gap-3">
        <span class="grid size-10 shrink-0 place-items-center rounded-md bg-accent/5 text-accent"
          ><FileText :size="20"
        /></span>
        <div class="min-w-0">
          <h3 class="truncate font-semibold text-ink">{{ file.name }}</h3>
          <p class="mt-1 text-xs text-muted">
            {{ file.pageCount ? pluralize(file.pageCount, 'page') : '— pages' }} · {{ formatFileSize(file.size) }}
          </p>
        </div>
      </div>
      <button
        class="rounded-md p-2 text-muted transition hover:bg-accent/10 hover:text-accent"
        title="Remove file"
        @click="emit('remove')"
      >
        <Trash2 :size="18" />
      </button>
    </div>

    <div
      v-if="file.warning"
      class="mx-5 mt-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
      role="status"
    >
      {{ file.warning }}
    </div>
    <div
      v-if="file.status === 'loading' && !file.pages.length"
      class="flex min-h-40 items-center justify-center p-6"
    >
      <Loader :label="file.label" />
    </div>
    <div v-else-if="file.status === 'error'" class="p-5 text-sm text-accent">{{ file.error }}</div>
    <div v-else class="space-y-5 p-5">
      <PagePreview :pages="file.pages" />
      <div
        v-if="file.status === 'loading'"
        class="flex justify-center border-t border-line pt-4"
      >
        <Loader :label="file.label" />
      </div>
      <div v-else class="rounded-md bg-line/20 p-4">
        <label :for="`range-${file.id}`" class="block text-sm font-semibold text-ink"
          >Pages to split</label
        >
        <p class="mt-1 text-xs text-muted">
          Separate ranges with commas, e.g.
          <code class="rounded bg-sheet px-1">1-3, 4-6</code>
        </p>
        <input
          :id="`range-${file.id}`"
          :value="file.rangeText"
          class="mt-3 w-full rounded-md border border-line bg-sheet px-3 py-2.5 text-sm outline-none ring-ink transition focus:ring-2"
          placeholder="e.g. 1-3, 4-6"
          @input="emit('update-range', $event.target.value)"
        />
      </div>
    </div>
  </article>
</template>
