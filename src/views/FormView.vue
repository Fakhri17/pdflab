<script setup>
import { onUnmounted } from 'vue'
import { AlertCircle, Download, RotateCcw } from '@lucide/vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import Loader from '@/components/shared/Loader.vue'
import { useFormStore } from '@/stores/useFormStore'
import { pluralize } from '@/utils/format'

const store = useFormStore()

function fieldLabel(name) {
  const last = name.split('.').pop() || name
  return last.replace(/[_-]+/g, ' ').trim() || name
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
      <div class="mx-auto max-w-3xl px-4 pt-8 sm:px-6 lg:px-8">
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <h1 class="font-display text-4xl leading-none">Fill Form</h1>
            <p class="mt-2 truncate font-mono text-xs text-muted">
              {{ store.file.name }}<template v-if="store.hasFields">
                · {{ pluralize(store.fields.length, 'field') }}</template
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

        <div
          v-else-if="!store.hasFields"
          class="rounded-md border border-line bg-sheet p-8 text-sm leading-6 text-ink/80"
        >
          This PDF has no fillable fields.
        </div>

        <section v-else class="space-y-5 rounded-md border border-line bg-sheet p-5 sm:p-6">
          <div v-for="field in store.fields" :key="field.name">
            <label
              v-if="field.type === 'checkbox'"
              class="flex cursor-pointer items-center gap-3 text-sm text-ink"
              :class="{ 'cursor-not-allowed opacity-60': field.readOnly }"
            >
              <input
                v-model="store.values[field.name]"
                type="checkbox"
                class="size-4 accent-ink"
                :disabled="field.readOnly"
              />
              <span class="capitalize">{{ fieldLabel(field.name) }}</span>
            </label>

            <fieldset v-else-if="field.type === 'radio'" :disabled="field.readOnly">
              <legend class="text-sm font-medium capitalize text-ink/80">
                {{ fieldLabel(field.name) }}
              </legend>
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
              <span class="capitalize">{{ fieldLabel(field.name) }}</span>
              <span v-if="field.readOnly" class="font-normal text-muted"> (locked)</span>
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
    </template>
  </div>
</template>
