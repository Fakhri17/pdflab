<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { AlertCircle, ArrowRight, CheckCircle2, ChevronDown, X } from '@lucide/vue'
import { useHandoffStore } from '@/stores/useHandoffStore'
import { SEO_ROUTES, TOOL_LIST } from '@/seo/routes'
import { MAX_FILE_SIZE } from '@/utils/file'

const router = useRouter()
const handoff = useHandoffStore()
const showAll = ref(false)

const isOversized = computed(() => (handoff.lastOutput?.file?.size || 0) > MAX_FILE_SIZE)
const fileSizeMb = computed(() =>
  ((handoff.lastOutput?.file?.size || 0) / (1024 * 1024)).toFixed(1),
)

const pdfTargets = computed(() =>
  TOOL_LIST.filter(
    (tool) => tool.key !== 'images-to-pdf' && tool.key !== handoff.lastOutput?.sourceTool,
  ),
)

const suggestedTargets = computed(() => {
  if (isOversized.value) {
    const compress = SEO_ROUTES.compress
    const rest = pdfTargets.value.filter((tool) => tool.key !== 'compress')
    return handoff.lastOutput?.sourceTool === 'compress'
      ? rest.slice(0, 4)
      : [compress, ...rest].filter(Boolean).slice(0, 4)
  }
  const relatedKeys = SEO_ROUTES[handoff.lastOutput?.sourceTool]?.related || []
  const related = relatedKeys
    .map((key) => SEO_ROUTES[key])
    .filter((tool) => tool && tool.key !== 'images-to-pdf' && tool.key !== handoff.lastOutput?.sourceTool)
  const fallback = pdfTargets.value.filter(
    (tool) => !related.some((item) => item.key === tool.key),
  )
  return [...related, ...fallback].slice(0, 4)
})

const remainingTargets = computed(() =>
  pdfTargets.value.filter((tool) => !suggestedTargets.value.some((item) => item.key === tool.key)),
)

function isTargetDisabled(tool) {
  return isOversized.value && tool.key !== 'compress'
}

function openIn(tool) {
  if (isTargetDisabled(tool)) return
  showAll.value = false
  handoff.sendTo(tool.path, router)
}

function dismiss() {
  showAll.value = false
  handoff.clearOutput()
}
</script>

<template>
  <transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="translate-y-4 opacity-0"
    enter-to-class="translate-y-0 opacity-100"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="translate-y-0 opacity-100"
    leave-to-class="translate-y-4 opacity-0"
  >
    <aside
      v-if="handoff.hasOutput"
      aria-label="Continue working on your PDF in another tool"
      class="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-4xl rounded-md border border-ink bg-sheet shadow-xl sm:inset-x-6"
    >
      <div class="flex flex-col gap-3 p-4">
        <div class="flex items-start justify-between gap-3">
          <div class="flex min-w-0 items-center gap-2.5">
            <CheckCircle2 :size="18" class="shrink-0 text-emerald-700" />
            <p class="truncate text-sm text-ink">
              <strong class="font-semibold">{{ handoff.lastOutput.filename }}</strong>
              <span class="text-muted"> — continue in another tool without re-uploading</span>
            </p>
          </div>
          <button
            type="button"
            class="rounded-md p-1 text-muted transition-colors hover:text-ink"
            title="Dismiss"
            aria-label="Dismiss"
            @click="dismiss"
          >
            <X :size="16" />
          </button>
        </div>

        <p
          v-if="isOversized"
          class="flex items-center gap-1.5 text-xs text-amber-700"
        >
          <AlertCircle :size="14" class="shrink-0" />
          <template v-if="handoff.lastOutput?.sourceTool === 'compress'">
            Output is {{ fileSizeMb }} MB (above the 20 MB limit for other tools). Try High
            compression to shrink it further.
          </template>
          <template v-else>
            Output is {{ fileSizeMb }} MB (above the 20 MB limit for most tools). Compress it first
            to use in other tools.
          </template>
        </p>

        <div class="flex flex-wrap items-center gap-2">
          <button
            v-for="tool in suggestedTargets"
            :key="tool.key"
            type="button"
            :disabled="isTargetDisabled(tool)"
            :title="isTargetDisabled(tool) ? 'Exceeds 20 MB limit — compress first' : undefined"
            class="inline-flex items-center gap-1.5 rounded-md border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper disabled:opacity-40 disabled:hover:border-line disabled:hover:bg-paper disabled:hover:text-ink"
            @click="openIn(tool)"
          >
            {{ tool.name }} <ArrowRight :size="13" />
          </button>

          <button
            v-if="remainingTargets.length"
            type="button"
            class="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-mono text-xs text-muted transition-colors hover:text-ink"
            @click="showAll = !showAll"
          >
            {{ showAll ? 'Less' : 'More tools' }}
            <ChevronDown :size="14" class="transition-transform" :class="{ 'rotate-180': showAll }" />
          </button>
        </div>

        <div v-if="showAll" class="flex flex-wrap gap-1.5 border-t border-line pt-3">
          <button
            v-for="tool in remainingTargets"
            :key="tool.key"
            type="button"
            :disabled="isTargetDisabled(tool)"
            :title="isTargetDisabled(tool) ? 'Exceeds 20 MB limit — compress first' : undefined"
            class="rounded-md border border-line px-2.5 py-1 text-xs text-ink/80 transition-colors hover:border-ink hover:bg-ink hover:text-paper disabled:opacity-40 disabled:hover:border-line disabled:hover:bg-transparent disabled:hover:text-ink/80"
            @click="openIn(tool)"
          >
            {{ tool.name }}
          </button>
        </div>
      </div>
    </aside>
  </transition>
</template>
