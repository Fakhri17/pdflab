<script setup>
import { FileText, Trash2 } from '@lucide/vue'
import Loader from '@/components/shared/Loader.vue'
import PagePreview from './PagePreview.vue'
import { formatFileSize } from '@/utils/format'

defineProps({ file: { type: Object, required: true } })
const emit = defineEmits(['remove', 'update-range'])
</script>

<template>
  <article class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 p-5">
      <div class="flex min-w-0 items-start gap-3">
        <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-red-50 text-red-500"
          ><FileText :size="20"
        /></span>
        <div class="min-w-0">
          <h3 class="truncate font-semibold text-slate-900">{{ file.name }}</h3>
          <p class="mt-1 text-xs text-slate-500">
            {{ file.pageCount || '—' }} halaman · {{ formatFileSize(file.size) }}
          </p>
        </div>
      </div>
      <button
        class="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
        title="Hapus file"
        @click="emit('remove')"
      >
        <Trash2 :size="18" />
      </button>
    </div>

    <div
      v-if="file.warning"
      class="mx-5 mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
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
    <div v-else-if="file.status === 'error'" class="p-5 text-sm text-red-600">{{ file.error }}</div>
    <div v-else class="space-y-5 p-5">
      <PagePreview :pages="file.pages" />
      <div
        v-if="file.status === 'loading'"
        class="flex justify-center border-t border-slate-100 pt-4"
      >
        <Loader :label="file.label" />
      </div>
      <div v-else class="rounded-xl bg-slate-50 p-4">
        <label :for="`range-${file.id}`" class="block text-sm font-semibold text-slate-800"
          >Halaman yang ingin dipisahkan</label
        >
        <p class="mt-1 text-xs text-slate-500">
          Pisahkan beberapa bagian dengan koma, contoh:
          <code class="rounded bg-white px-1">1-3, 4-6</code>
        </p>
        <input
          :id="`range-${file.id}`"
          :value="file.rangeText"
          class="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none ring-indigo-500 transition focus:ring-2"
          placeholder="Contoh: 1-3, 4-6"
          @input="emit('update-range', $event.target.value)"
        />
      </div>
    </div>
  </article>
</template>
