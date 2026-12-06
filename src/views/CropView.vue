<script setup>
import { onUnmounted } from 'vue'
import { AlertCircle, Download, RotateCcw } from '@lucide/vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import Loader from '@/components/shared/Loader.vue'
import { useCropStore } from '@/stores/useCropStore'
import { pluralize } from '@/utils/format'

const store = useCropStore()
const sides = [
  { key: 'top', label: 'Top' },
  { key: 'bottom', label: 'Bottom' },
  { key: 'left', label: 'Left' },
  { key: 'right', label: 'Right' },
]
const presets = [0, 5, 10, 20]

onUnmounted(store.reset)
</script>

<template>
  <div :class="store.hasFile ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFile">
      <section class="mx-auto max-w-3xl">
        <h1 class="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          Crop PDF<span class="text-accent">.</span>
        </h1>
        <p class="mt-4 text-base leading-7 text-muted">
          Trim off page edges you do not need.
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
      <ToolSeoSection tool="crop" />
    </template>

    <template v-else>
      <div class="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <h1 class="font-display text-4xl leading-none">Crop PDF</h1>
            <p class="mt-2 truncate font-mono text-xs text-muted">
              {{ store.file.name }}<template v-if="store.pageCount">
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
          <Loader label="Reading PDF..." />
        </div>
        <div v-else class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section
            class="flex min-h-[480px] flex-col items-center justify-center gap-3 rounded-md border border-line bg-line/25 p-6"
          >
            <div class="relative border border-line bg-white">
              <img
                :src="store.preview"
                alt="First page preview"
                class="block max-h-[720px] max-w-full"
              />
              <div class="pointer-events-none absolute inset-0">
                <div
                  class="absolute inset-x-0 top-0 bg-ink/45"
                  :style="{ height: `${store.marginPercent.top}%` }"
                />
                <div
                  class="absolute inset-x-0 bottom-0 bg-ink/45"
                  :style="{ height: `${store.marginPercent.bottom}%` }"
                />
                <div
                  class="absolute left-0 bg-ink/45"
                  :style="{
                    top: `${store.marginPercent.top}%`,
                    bottom: `${store.marginPercent.bottom}%`,
                    width: `${store.marginPercent.left}%`,
                  }"
                />
                <div
                  class="absolute right-0 bg-ink/45"
                  :style="{
                    top: `${store.marginPercent.top}%`,
                    bottom: `${store.marginPercent.bottom}%`,
                    width: `${store.marginPercent.right}%`,
                  }"
                />
                <div
                  class="absolute border border-dashed border-accent"
                  :style="{
                    top: `${store.marginPercent.top}%`,
                    bottom: `${store.marginPercent.bottom}%`,
                    left: `${store.marginPercent.left}%`,
                    right: `${store.marginPercent.right}%`,
                  }"
                />
              </div>
            </div>
            <p class="font-mono text-xs text-muted">Dark area will be removed · Page 1</p>
          </section>

          <section class="space-y-6 rounded-md border border-line bg-sheet p-5 sm:p-6">
            <fieldset>
              <legend class="mb-2 text-sm font-medium text-ink/80">Margin on all sides</legend>
              <div class="grid grid-cols-4 gap-2">
                <button
                  v-for="preset in presets"
                  :key="preset"
                  class="rounded-md border border-line px-2 py-2 font-mono text-xs text-ink/75 transition-colors hover:border-ink"
                  @click="store.setAllMargins(preset)"
                >
                  {{ preset }} mm
                </button>
              </div>
            </fieldset>

            <div class="grid grid-cols-2 gap-3">
              <label
                v-for="side in sides"
                :key="side.key"
                class="block text-sm font-medium text-ink/80"
              >
                {{ side.label }} <span class="font-normal text-muted">(mm)</span>
                <input
                  v-model.number="store.margins[side.key]"
                  type="number"
                  min="0"
                  step="1"
                  class="mt-1.5 w-full rounded-md border border-line bg-sheet px-3 py-2.5 text-sm outline-none focus:border-ink"
                />
              </label>
            </div>

            <label class="block text-sm font-medium text-ink/80">
              Pages <span class="font-normal text-muted">(blank = all)</span>
              <input
                v-model="store.pages"
                type="text"
                placeholder="e.g. 1-3, 5"
                class="mt-1.5 w-full rounded-md border border-line bg-sheet px-3 py-2.5 text-sm outline-none focus:border-ink"
              />
            </label>

            <p v-if="store.isTooLarge" class="text-xs text-amber-700">
              Margin is too large, almost the whole page will be cropped out.
            </p>
            <div
              v-if="store.error"
              class="flex items-start gap-2 rounded-md border border-accent/30 bg-accent/5 p-3 text-sm text-accent"
              role="alert"
            >
              <AlertCircle :size="17" class="mt-0.5 shrink-0" />{{ store.error }}
            </div>

            <button
              :disabled="!store.canProcess"
              class="inline-flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-3 text-sm font-semibold text-paper transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
              @click="store.process"
            >
              <Download :size="18" />
              {{ store.isProcessing ? 'Processing...' : 'Download PDF' }}
            </button>
          </section>
        </div>
      </div>
    </template>
  </div>
</template>
