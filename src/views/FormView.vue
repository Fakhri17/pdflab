<script setup>
import { onUnmounted } from 'vue'
import { AlertCircle, ChevronLeft, ChevronRight, Download, RotateCcw } from '@lucide/vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import Loader from '@/components/shared/Loader.vue'
import { useFormStore } from '@/stores/useFormStore'
import { useReceiveHandoff } from '@/composables/useToolHandoff'
import { pluralize } from '@/utils/format'

const store = useFormStore()
useReceiveHandoff(store.addFile)

function fieldLabel(name) {
  const last = name.split('.').pop() || name
  return last.replace(/[_-]+/g, ' ').trim() || name
}

function focusField(field) {
  if (field.page && field.page !== store.currentPage) {
    store.goToPage(field.page)
  }
}

const inputClass =
  'mt-1.5 w-full rounded-md border border-line bg-sheet px-3 py-2.5 text-sm outline-none focus:border-ink disabled:cursor-not-allowed disabled:opacity-60'

onUnmounted(store.reset)
</script>

<template>
  <div :class="store.hasFile ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFile">
      <section class="mx-auto max-w-3xl">
        <h1 class="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          Fill Form<span class="text-accent">.</span>
        </h1>
        <p class="mt-4 text-base leading-7 text-muted">
          Fill out PDF forms without printing them first.
        </p>
        <div class="mt-10"><UploadZone :multiple="false" @files="store.addFile" /></div>
        <div
          v-if="store.error"
          class="mt-4 flex items-start gap-3 rounded-md border border-accent/30 bg-accent/5 p-4 text-sm text-accent"
          role="alert"
        >
          <AlertCircle :size="19" class="mt-0.5 shrink-0" />
          <p>{{ store.error }}</p>
        </div>
      </section>
      <ToolSeoSection tool="forms" />
    </template>

    <template v-else>
      <div class="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <h1 class="font-display text-4xl leading-none">Fill Form</h1>
            <p class="mt-2 truncate font-mono text-xs text-muted">
              {{ store.file.name }}<template v-if="store.hasFields">
                · {{ pluralize(store.fields.length, 'field') }}</template
              ><template v-if="store.pageCount">
                · {{ pluralize(store.pageCount, 'page') }}</template
              >
            </p>
          </div>
          <button
            class="inline-flex items-center gap-2 rounded-md border border-line bg-sheet px-3 py-2 text-sm font-medium text-ink/80 transition-colors hover:border-ink"
            :disabled="store.isProcessing"
            @click="store.reset"
          >
            <RotateCcw :size="16" /> Change PDF
          </button>
        </div>

        <div v-if="store.isLoading" class="rounded-md border border-line bg-sheet p-10">
          <Loader label="Reading form..." />
        </div>

        <div v-else class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <section
            class="flex min-h-[480px] flex-col rounded-md border border-line bg-line/25 lg:sticky lg:top-20 lg:self-start"
          >
            <div
              class="flex items-center justify-between gap-3 border-b border-line bg-sheet px-4 py-2.5"
            >
              <span class="font-mono text-xs text-muted">
                Live preview<template v-if="store.isRenderingPreview"> · updating...</template>
              </span>
              <div class="flex items-center gap-2 font-mono text-xs text-muted">
                <button
                  type="button"
                  class="rounded-md border border-line bg-sheet p-1.5 text-ink transition-colors hover:border-ink disabled:opacity-30"
                  :disabled="store.currentPage <= 1"
                  title="Previous page"
                  @click="store.goToPage(store.currentPage - 1)"
                >
                  <ChevronLeft :size="15" />
                </button>
                <span class="min-w-14 text-center">
                  {{ store.currentPage }} / {{ store.pageCount || 1 }}
                </span>
                <button
                  type="button"
                  class="rounded-md border border-line bg-sheet p-1.5 text-ink transition-colors hover:border-ink disabled:opacity-30"
                  :disabled="store.currentPage >= store.pageCount"
                  title="Next page"
                  @click="store.goToPage(store.currentPage + 1)"
                >
                  <ChevronRight :size="15" />
                </button>
              </div>
            </div>

            <div class="flex flex-1 flex-col items-center justify-center gap-3 p-5">
              <img
                v-if="store.preview"
                :src="store.preview"
                :alt="`Preview of page ${store.currentPage}`"
                class="max-h-[720px] max-w-full border border-line bg-white object-contain transition-opacity"
                :class="{ 'opacity-65': store.isRenderingPreview }"
              />
              <p v-if="store.previewError" class="text-xs text-amber-700">
                Could not update live preview: {{ store.previewError }}
              </p>
            </div>
          </section>

          <div
            v-if="!store.hasFields"
            class="self-start rounded-md border border-line bg-sheet p-8 text-sm leading-6 text-ink/80"
          >
            This PDF has no fillable fields.
          </div>

          <section v-else class="space-y-5 self-start rounded-md border border-line bg-sheet p-5 sm:p-6">
            <div v-for="field in store.fields" :key="field.name" @focusin="focusField(field)">
              <label
                v-if="field.type === 'checkbox'"
                class="flex cursor-pointer items-center justify-between gap-3 text-sm text-ink"
                :class="{ 'cursor-not-allowed opacity-60': field.readOnly }"
                @click="focusField(field)"
              >
                <span class="flex items-center gap-3">
                  <input
                    v-model="store.values[field.name]"
                    type="checkbox"
                    class="size-4 accent-ink"
                    :disabled="field.readOnly"
                  />
                  <span class="capitalize">{{ fieldLabel(field.name) }}</span>
                </span>
                <span v-if="field.page && store.pageCount > 1" class="font-mono text-[11px] text-muted">
                  p.{{ field.page }}
                </span>
              </label>

              <fieldset v-else-if="field.type === 'radio'" :disabled="field.readOnly">
                <div class="flex items-center justify-between gap-2">
                  <legend class="text-sm font-medium capitalize text-ink/80">
                    {{ fieldLabel(field.name) }}
                  </legend>
                  <span v-if="field.page && store.pageCount > 1" class="font-mono text-[11px] text-muted">
                    p.{{ field.page }}
                  </span>
                </div>
                <div class="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                  <label
                    v-for="option in field.options"
                    :key="option"
                    class="flex cursor-pointer items-center gap-2 text-sm text-ink"
                  >
                    <input
                      v-model="store.values[field.name]"
                      type="radio"
                      :name="field.name"
                      :value="option"
                      class="size-4 accent-ink"
                    />
                    {{ option }}
                  </label>
                </div>
              </fieldset>

              <label v-else class="block text-sm font-medium text-ink/80">
                <span class="flex items-center justify-between gap-2">
                  <span>
                    <span class="capitalize">{{ fieldLabel(field.name) }}</span>
                    <span v-if="field.readOnly" class="font-normal text-muted"> (locked)</span>
                  </span>
                  <span v-if="field.page && store.pageCount > 1" class="font-mono text-[11px] font-normal text-muted">
                    p.{{ field.page }}
                  </span>
                </span>
                <select
                  v-if="field.type === 'dropdown'"
                  v-model="store.values[field.name]"
                  :class="inputClass"
                  :disabled="field.readOnly"
                >
                  <option value="">—</option>
                  <option v-for="option in field.options" :key="option" :value="option">
                    {{ option }}
                  </option>
                </select>
                <select
                  v-else-if="field.type === 'list'"
                  v-model="store.values[field.name]"
                  :class="inputClass"
                  :multiple="field.multiple"
                  :disabled="field.readOnly"
                >
                  <option v-for="option in field.options" :key="option" :value="option">
                    {{ option }}
                  </option>
                </select>
                <textarea
                  v-else-if="field.multiline"
                  v-model="store.values[field.name]"
                  rows="3"
                  :maxlength="field.maxLength"
                  :class="inputClass"
                  :disabled="field.readOnly"
                />
                <input
                  v-else
                  v-model="store.values[field.name]"
                  type="text"
                  :maxlength="field.maxLength"
                  :class="inputClass"
                  :disabled="field.readOnly"
                />
              </label>
            </div>

            <div class="border-t border-line pt-5">
              <label class="flex cursor-pointer items-start gap-3 text-sm text-ink">
                <input v-model="store.flatten" type="checkbox" class="mt-0.5 size-4 accent-ink" />
                <span>
                  Lock fields
                  <span class="block text-xs text-muted">
                    Fields become part of the page and can no longer be edited.
                  </span>
                </span>
              </label>
            </div>

            <div
              v-if="store.error"
              class="flex items-start gap-2 rounded-md border border-accent/30 bg-accent/5 p-3 text-sm text-accent"
              role="alert"
            >
              <AlertCircle :size="17" class="mt-0.5 shrink-0" />{{ store.error }}
            </div>

            <button
              :disabled="store.isProcessing"
              class="inline-flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-3 text-sm font-semibold text-paper transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
              @click="store.process"
            >
              <Download :size="18" />
              {{ store.isProcessing ? 'Saving...' : 'Download PDF' }}
            </button>
          </section>
        </div>
      </div>
    </template>
  </div>
</template>
