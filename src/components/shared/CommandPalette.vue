<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowRight, Search, X } from '@lucide/vue'
import { TOOL_LIST, getToolCategory } from '@/seo/routes'

const router = useRouter()
const open = ref(false)
const query = ref('')
const activeIndex = ref(0)
const inputEl = ref(null)
const optionEls = ref([])
let previousFocus = null
let previousOverflow = ''

const searchableItems = computed(() =>
  TOOL_LIST.map((tool) => ({
    ...tool,
    category: getToolCategory(tool.key),
  })),
)

const filtered = computed(() => {
  const term = query.value.trim().toLowerCase()
  if (!term) return searchableItems.value
  return searchableItems.value.filter((item) =>
    `${item.name} ${item.cardDescription} ${item.category} ${item.path}`
      .toLowerCase()
      .includes(term),
  )
})

const activeOptionId = computed(() => {
  const item = filtered.value[activeIndex.value]
  return item ? `palette-option-${item.key}` : undefined
})

function openPalette() {
  if (open.value) return
  previousFocus = document.activeElement
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  open.value = true
  query.value = ''
  activeIndex.value = 0
  nextTick(() => inputEl.value?.focus())
}

function closePalette(restoreFocus = true) {
  if (!open.value) return
  open.value = false
  document.body.style.overflow = previousOverflow
  if (restoreFocus && previousFocus instanceof HTMLElement) {
    nextTick(() => previousFocus.focus())
  }
  previousFocus = null
}

function selectItem(item) {
  if (!item) return
  closePalette(false)
  router.push(item.path)
}

function handleGlobalKeydown(event) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    if (open.value) closePalette()
    else openPalette()
    return
  }
  if (!open.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    closePalette()
  } else if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (filtered.value.length) {
      activeIndex.value = (activeIndex.value + 1) % filtered.value.length
    }
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    if (filtered.value.length) {
      activeIndex.value = (activeIndex.value - 1 + filtered.value.length) % filtered.value.length
    }
  } else if (event.key === 'Enter') {
    event.preventDefault()
    selectItem(filtered.value[activeIndex.value])
  }
}

watch(query, () => {
  activeIndex.value = 0
})

watch(activeIndex, (index) => {
  if (!open.value) return
  nextTick(() => {
    optionEls.value[index]?.scrollIntoView({ block: 'nearest' })
  })
})

onMounted(() => {
  window.addEventListener('keydown', handleGlobalKeydown)
  window.addEventListener('pdflab:open-palette', openPalette)
})

onUnmounted(() => {
  if (open.value) document.body.style.overflow = previousOverflow
  window.removeEventListener('keydown', handleGlobalKeydown)
  window.removeEventListener('pdflab:open-palette', openPalette)
})
</script>

<template>
  <transition
    enter-active-class="transition duration-150 ease-out"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition duration-100 ease-in"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-start justify-center bg-ink/50 px-4 pt-16 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Search PDF tools"
      @click="closePalette"
    >
      <div
        class="w-full max-w-xl overflow-hidden rounded-md border border-ink bg-sheet shadow-2xl"
        @click.stop
      >
        <div class="flex items-center gap-3 border-b border-line px-4 py-3">
          <Search :size="18" class="shrink-0 text-muted" />
          <input
            ref="inputEl"
            v-model="query"
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-list"
            :aria-activedescendant="activeOptionId"
            placeholder="Jump to a PDF tool (e.g. merge, compress, sign, diff)..."
            class="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
          />
          <button
            type="button"
            class="rounded p-1 text-muted hover:text-ink"
            aria-label="Close search"
            @click="closePalette"
          >
            <X :size="16" />
          </button>
        </div>

        <ul
          v-if="filtered.length"
          id="command-palette-list"
          role="listbox"
          class="max-h-80 divide-y divide-line/60 overflow-y-auto p-1.5"
        >
          <li
            v-for="(item, index) in filtered"
            :id="`palette-option-${item.key}`"
            :key="item.key"
            :ref="(el) => (optionEls[index] = el)"
            role="option"
            :aria-selected="index === activeIndex"
          >
            <button
              type="button"
              class="flex w-full items-center justify-between gap-3 rounded px-3 py-2.5 text-left transition-colors"
              :class="
                index === activeIndex
                  ? 'bg-ink text-paper'
                  : 'text-ink hover:bg-paper'
              "
              @mouseenter="activeIndex = index"
              @click="selectItem(item)"
            >
              <div class="min-w-0">
                <p class="text-sm font-medium">{{ item.name }}</p>
                <p
                  class="truncate text-xs"
                  :class="index === activeIndex ? 'text-paper/75' : 'text-muted'"
                >
                  {{ item.cardDescription }}
                </p>
              </div>
              <div class="flex shrink-0 items-center gap-2">
                <span
                  class="hidden font-mono text-[10px] sm:inline"
                  :class="index === activeIndex ? 'text-paper/65' : 'text-muted'"
                >
                  {{ item.category }}
                </span>
                <ArrowRight :size="14" />
              </div>
            </button>
          </li>
        </ul>

        <p v-else class="px-4 py-8 text-center text-sm text-muted">
          No tools matched “{{ query }}”.
        </p>

        <div
          class="flex items-center justify-between border-t border-line bg-paper px-4 py-2 font-mono text-[11px] text-muted"
        >
          <span>↑↓ navigate · Enter open</span>
          <span>Esc close</span>
        </div>
      </div>
    </div>
  </transition>
</template>
